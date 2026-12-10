import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { Firmante } from '../../models/firma';

/** Estados de la pantalla de firma. */
type EstadoFirma = 'inicio' | 'enviado' | 'verificado';

/** Vigencia del OTP en el backend (RN-06: 10 minutos). */
const VIGENCIA_SEGUNDOS = 600;

/**
 * Firma digital con código OTP por WhatsApp (RF-14 a RF-20).
 *
 * Todo el código vive en el BACKEND (FirmaService):
 *   RF-14  POST /api/prestamos/{id}/firmas      → genera y envía el OTP
 *   RF-15  POST /api/prestamos/{id}/firmar      → verifica y firma
 *   RF-16  GET  /api/prestamos/{id}/firmas      → registro de firmas
 *   RF-15  POST /api/actualizaciones/{id}/aplicar → aplica los datos (RN-07)
 *
 * RN-06 código de 6 dígitos, un solo uso, 10 minutos de vigencia.
 * RN-11 3 intentos; a la 3a falla el backend emite y reenvía OTRO código
 *       (el mensaje con el código nuevo llega en la alerta del interceptor).
 *
 * En modo simulado el backend devuelve `codigoSimulado` para mostrarlo en
 * pantalla (evidencia del taller).
 */
@Component({
  selector: 'app-firmar',
  imports: [RouterLink],
  styleUrl: './firmar.page.css',
  templateUrl: './firmar.page.html',
})
export class FirmarPage implements OnInit, OnDestroy {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  protected readonly conexion = inject(ConexionService);

  @ViewChildren('casilla') private casillas?: QueryList<ElementRef<HTMLInputElement>>;

  /** Documento que se está firmando. */
  protected readonly docTipo = signal('prestamo');
  protected readonly referencia = signal('');
  protected readonly firmante = signal<Firmante>('empleado');
  protected readonly volver = signal('/prestamos');

  protected readonly estado = signal<EstadoFirma>('inicio');
  /** Código recibido del backend en modo simulado (para mostrarlo). */
  protected readonly codigoDemo = signal<string | null>(null);
  /** Las 6 casillas del código. */
  protected readonly digitos = signal<string[]>(['', '', '', '', '', '']);
  /** Mensaje de error/éxito bajo las casillas. */
  protected readonly mensaje = signal('');
  protected readonly hayError = signal(false);
  /** Minutos:segundos restantes del código. */
  protected readonly restante = signal(0);
  /** true mientras el backend confirma el envío. */
  protected readonly enviando = signal(false);

  /** true cuando no se recibió ningún documento por la URL. */
  protected readonly sinDocumento = signal(false);

  private intervalo: ReturnType<typeof setInterval> | undefined;

  ngOnInit(): void {
    this.ruta.queryParams.subscribe((q) => {
      const ref = q['ref'];
      this.sinDocumento.set(!ref);
      this.docTipo.set(String(q['doc'] ?? 'prestamo'));
      this.referencia.set(String(ref ?? ''));
      this.firmante.set(q['firmante'] === 'gerente' ? 'gerente' : 'empleado');
      this.volver.set(String(q['volver'] ?? '/prestamos'));

      clearInterval(this.intervalo);
      this.digitos.set(['', '', '', '', '', '']);
      this.mensaje.set('');
      this.hayError.set(false);
      this.restante.set(0);
      this.enviando.set(false);

      // El OTP de una actualización se genera al proponer el cambio (RF-14):
      // llega por la URL y aquí solo se muestra y se verifica.
      const codigo = q['codigo'] ? String(q['codigo']) : '';
      if (this.docTipo() === 'actualizacion' && ref) {
        this.codigoDemo.set(codigo || null);
        this.estado.set('enviado');
        this.arrancarReloj(VIGENCIA_SEGUNDOS);
        this.restantarActualizacion(Number(ref));
      } else {
        this.codigoDemo.set(null);
        this.estado.set('inicio');
      }
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalo);
  }

  /** Texto del contador en mm:ss. */
  protected readonly reloj = computed(() => {
    const segundos = Math.max(0, this.restante());
    const mm = String(Math.floor(segundos / 60)).padStart(2, '0');
    const ss = String(segundos % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  });

  /** Título del documento que se firma. */
  protected readonly documento = computed(() => {
    const ref = this.referencia();
    if (this.docTipo() === 'actualizacion') return `Actualización de datos #${ref}`;
    return `Préstamo #${ref}`;
  });

  /** Nombre del firmante. */
  protected readonly quienFirma = computed(() =>
    this.firmante() === 'gerente' ? 'Gerente del Fondo' : 'Empleado',
  );

  /** Fecha y hora en que se registró la firma. */
  hoy(): string {
    return new Date().toLocaleString('es-CO', { hour12: false });
  }

  /* -------------------------- acciones ----------------------- */

  /**
   * RF-14 / RF-18 / RF-19: pide el código al backend, que lo genera,
   * lo guarda como 'pendiente' y lo envía por WhatsApp.
   */
  enviar(): void {
    if (this.sinDocumento()) return;

    // Una actualización ya tiene su código (se generó al proponer el cambio)
    if (this.docTipo() === 'actualizacion') {
      if (this.codigoDemo()) {
        this.estado.set('enviado');
        this.arrancarReloj(VIGENCIA_SEGUNDOS);
      } else {
        this.mensaje.set(
          'El código se generó al proponer el cambio. Si lo perdiste, vuelve a editar los datos del empleado.',
        );
        this.hayError.set(true);
      }
      return;
    }

    this.enviando.set(true);
    this.api.solicitarFirma(Number(this.referencia()), this.firmante()).subscribe({
      next: (respuesta) => {
        this.enviando.set(false);
        this.codigoDemo.set(respuesta.codigoSimulado ?? null);
        this.estado.set('enviado');
        this.mensaje.set('');
        this.hayError.set(false);
        this.digitos.set(['', '', '', '', '', '']);
        this.arrancarReloj(VIGENCIA_SEGUNDOS);
        this.conexion.marcarEnLinea();
      },
      error: () => {
        this.enviando.set(false);
        this.conexion.marcarSinConexion();
      },
    });
  }

  /** Pide un código nuevo al backend (invalida el anterior). */
  reenviar(): void {
    if (this.docTipo() === 'actualizacion') {
      Swal.fire({
        icon: 'info',
        title: 'Código de la actualización',
        text: 'Este código se emitió al proponer el cambio de datos. Si fallaste 3 veces, el backend emite uno nuevo y lo muestra en la alerta.',
        confirmButtonText: 'Entendido',
      });
      return;
    }
    this.enviar();
  }

  /**
   * RF-15 / RF-20: verifica el código con el backend.
   *  - préstamo → firma del empleado o de la gerente (RN-08 al completar las 2)
   *  - actualización → aplica los cambios sobre el empleado (RN-07)
   */
  verificar(): void {
    const codigo = this.digitos().join('');
    if (codigo.length < 6) {
      this.mensaje.set('Escribe los 6 dígitos del código.');
      this.hayError.set(true);
      return;
    }

    const id = Number(this.referencia());
    const peticion: Observable<unknown> =
      this.docTipo() === 'actualizacion'
        ? this.api.aplicarActualizacion(id, codigo)
        : this.api.firmarPrestamo(id, this.firmante(), codigo);

    peticion.subscribe({
      next: () => {
        clearInterval(this.intervalo);
        this.estado.set('verificado');
        this.mensaje.set('');
        this.hayError.set(false);
        this.conexion.marcarEnLinea();
      },
      // Los 400 (código incorrecto, vencido, 3 intentos) los pinta el
      // interceptor con el mensaje exacto del backend.
      error: () => {
        this.mensaje.set('Revisa el código e inténtalo de nuevo.');
        this.hayError.set(true);
        setTimeout(() => this.digitos.set(['', '', '', '', '', '']), 350);
        setTimeout(() => this.enfocar(0), 400);
        this.conexion.marcarEnLinea();
      },
    });
  }

  /** Vuelve a la pantalla de origen con la firma ya puesta. */
  volverAlDocumento(): void {
    this.router.navigateByUrl(this.volver());
  }

  /* --------------------- entradas del código ------------------ */

  /** Escribe el dígito de una casilla y avanza al siguiente. */
  alEscribir(indice: number, evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const valor = entrada.value.replace(/\D/g, '').slice(-1);
    this.digitos.update((actual) => {
      const copia = [...actual];
      copia[indice] = valor;
      return copia;
    });
    this.hayError.set(false);
    this.mensaje.set('');
    if (valor && indice < 5) this.enfocar(indice + 1);
  }

  /** Retrocede con Backspace si la casilla está vacía. */
  alRetroceder(indice: number, evento: KeyboardEvent): void {
    if (evento.key !== 'Backspace') return;
    if (this.digitos()[indice]) return;
    if (indice > 0) {
      this.enfocar(indice - 1);
      this.digitos.update((actual) => {
        const copia = [...actual];
        copia[indice - 1] = '';
        return copia;
      });
      evento.preventDefault();
    }
  }

  /** Pega los 6 dígitos de golpe desde el portapapeles. */
  alPegar(evento: Event): void {
    const texto = (evento as ClipboardEvent).clipboardData?.getData('text') ?? '';
    const limpio = texto.replace(/\D/g, '').slice(0, 6);
    if (!limpio) return;
    this.digitos.set([
      limpio[0] ?? '',
      limpio[1] ?? '',
      limpio[2] ?? '',
      limpio[3] ?? '',
      limpio[4] ?? '',
      limpio[5] ?? '',
    ]);
    this.hayError.set(false);
    this.mensaje.set('');
    this.enfocar(Math.min(limpio.length, 6) - 1);
  }

  /** Enfoca la casilla indicada. */
  private enfocar(indice: number): void {
    const casilla = this.casillas?.get(Math.max(0, indice));
    casilla?.nativeElement.focus();
    casilla?.nativeElement.select?.();
  }

  /** Arranca el contador regresivo de vigencia (RN-06: 10 minutos). */
  private arrancarReloj(segundos: number): void {
    clearInterval(this.intervalo);
    this.restante.set(segundos);
    this.intervalo = setInterval(() => {
      const restante = this.restante() - 1;
      this.restante.set(restante);
      if (restante <= 0) {
        clearInterval(this.intervalo);
        this.mensaje.set('El código venció. Solicita uno nuevo.');
        this.hayError.set(true);
      }
    }, 1000);
  }

  /**
   * Ajusta el reloj con la vigencia REAL de la solicitud: el código de una
   * actualización se emitió al proponer el cambio, no ahora.
   */
  private restantarActualizacion(id: number): void {
    this.api.obtenerActualizacion(id, true).subscribe({
      next: (solicitud) => {
        const creado = new Date(String(solicitud.creadoEl).replace(' ', 'T')).getTime();
        if (Number.isNaN(creado)) return;
        const transcurridos = Math.floor((Date.now() - creado) / 1000);
        const restante = VIGENCIA_SEGUNDOS - transcurridos;
        if (restante <= 0) {
          clearInterval(this.intervalo);
          this.restante.set(0);
          this.mensaje.set('El código venció. Vuelve a editar los datos para emitir uno nuevo.');
          this.hayError.set(true);
        } else {
          this.restante.set(restante);
        }
      },
      error: () => {},
    });
  }

  /** Cierra la alerta de demo del taller. */
  avisoDeDemo(): void {
    Swal.fire({
      icon: 'info',
      title: 'Modo de prueba',
      text: 'Por ahora el código de verificación se muestra en pantalla en lugar de enviarse al celular. Cuando se habilite el envío real por WhatsApp, el código llegará directo al teléfono sin cambiar nada más.',
      confirmButtonText: 'Entendido',
    });
  }
}
