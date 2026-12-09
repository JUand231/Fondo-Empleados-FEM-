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
import Swal from 'sweetalert2';
import { FirmaService, Firmante } from '../../services/firma.service';

/** Estados de la pantalla de firma. */
type EstadoFirma = 'inicio' | 'enviado' | 'verificado';

/**
 * Firma digital con código OTP por WhatsApp (RF-14 a RF-20).
 *
 * Flujo: enviar código → el usuario digita los 6 dígitos → validar →
 * firma registrada. Reglas aplicadas por FirmaService:
 *   RN-06 código de 6 dígitos, un solo uso, vigencia de 10 minutos;
 *   RN-11 3 intentos como máximo; luego hay que pedir un código nuevo.
 *
 * En modo simulado el código se muestra en pantalla (evidencia para la
 * captura del taller) en vez de llegar por WhatsApp.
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
  private readonly servicio = inject(FirmaService);

  @ViewChildren('casilla') private casillas?: QueryList<ElementRef<HTMLInputElement>>;

  /** Documento que se está firmando. */
  protected readonly docTipo = signal('prestamo');
  protected readonly referencia = signal('');
  protected readonly firmante = signal<Firmante>('empleado');
  protected readonly volver = signal('/prestamos');

  protected readonly estado = signal<EstadoFirma>('inicio');
  /** Código generado en modo simulado (para que el aprendiz pueda verlo). */
  protected readonly codigoDemo = signal<string | null>(null);
  /** Las 6 casillas del código. */
  protected readonly digitos = signal<string[]>(['', '', '', '', '', '']);
  /** Mensaje de error/éxito bajo las casillas. */
  protected readonly mensaje = signal('');
  protected readonly hayError = signal(false);
  /** Minutos:segundos restantes del código. */
  protected readonly restante = signal(0);

  /** true cuando no se recibió ningún documento por la URL. */
  protected readonly sinDocumento = signal(false);

  private intervalo: ReturnType<typeof setInterval> | undefined;

  ngOnInit(): void {
    this.ruta.queryParams.subscribe((q) => {
      const ref = q['ref'];
      this.sinDocumento.set(!ref);
      this.docTipo.set(String(q['doc'] ?? 'prestamo'));
      this.referencia.set(String(ref ?? 'demo'));
      this.firmante.set(q['firmante'] === 'gerente' ? 'gerente' : 'empleado');
      this.volver.set(String(q['volver'] ?? '/prestamos'));

      this.estado.set('inicio');
      this.codigoDemo.set(null);
      this.digitos.set(['', '', '', '', '', '']);
      this.mensaje.set('');
      this.hayError.set(false);
      this.restante.set(0);
      clearInterval(this.intervalo);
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

  /** RN-06: genera el código y arranca la vigencia de 10 minutos. */
  enviar(): void {
    const codigo = this.servicio.generarCodigo(this.docTipo(), this.referencia(), this.firmante());
    this.codigoDemo.set(codigo);
    this.estado.set('enviado');
    this.mensaje.set('');
    this.hayError.set(false);
    this.digitos.set(['', '', '', '', '', '']);
    this.restante.set(600);

    clearInterval(this.intervalo);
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

  /** Pide un código nuevo (reinicia los intentos). */
  reenviar(): void {
    this.enviar();
  }

  /** RN-06/RN-11: valida el código escrito. */
  verificar(): void {
    const codigo = this.digitos().join('');
    if (codigo.length < 6) {
      this.mensaje.set('Escribe los 6 dígitos del código.');
      this.hayError.set(true);
      return;
    }

    const resultado = this.servicio.validar(
      this.docTipo(),
      this.referencia(),
      this.firmante(),
      codigo,
    );

    if (resultado.ok) {
      clearInterval(this.intervalo);
      this.estado.set('verificado');
      this.mensaje.set('');
      this.hayError.set(false);
      return;
    }

    // Error: marca las casillas y limpia el código escrito
    this.mensaje.set(resultado.mensaje);
    this.hayError.set(true);
    setTimeout(() => this.digitos.set(['', '', '', '', '', '']), 350);
    setTimeout(() => {
      this.enfocar(0);
    }, 400);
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

  /** Cierra la alerta de éxito del taller. */
  avisoDeDemo(): void {
    Swal.fire({
      icon: 'info',
      title: 'Modo simulado',
      text: 'El código se muestra en pantalla porque WhatsApp aún no está conectado (FEM_WHATSAPP_PROVIDER=simulado).',
      confirmButtonText: 'Entendido',
    });
  }
}
