import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe, NgClass } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../../services/api.service';
import { ConexionService } from '../../../services/conexion.service';
import { Empleado } from '../../../models/empleado';
import { Prestamo, SimulacionPrestamo } from '../../../models/prestamo';
import { TipoPrestamo } from '../../../models/tipo-prestamo';

/**
 * Nueva solicitud de préstamo (RF-09, RF-10).
 *
 * El formulario no calcula nada por su cuenta: mientras el usuario escribe
 * llama a GET /api/prestamos/simular, que ejecuta en el backend la RN-03
 * (fórmula francesa), la RN-04 (límites del tipo) y la RN-05 (capacidad de
 * endeudamiento ≤ 50 % del salario). Aquí solo se pinta el resultado.
 */
@Component({
  selector: 'app-prestamo-nuevo',
  imports: [RouterLink, CurrencyPipe, NgClass],
  styleUrl: './prestamo-nuevo.page.css',
  templateUrl: './prestamo-nuevo.page.html',
})
export class PrestamoNuevoPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly conexion = inject(ConexionService);

  /** Empleados activos (los candidatos a solicitar). */
  protected readonly empleados = signal<Empleado[]>([]);
  /** Tipos de préstamo parametrizados (RF-08). */
  protected readonly tipos = signal<TipoPrestamo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);

  /* ---------------------- formulario ---------------------- */
  protected readonly empleadoId = signal<number | null>(null);
  protected readonly tipoId = signal<number | null>(null);
  protected readonly monto = signal<number>(0);
  protected readonly plazo = signal<number>(12);
  protected readonly descuentaNomina = signal(true);
  protected readonly intentado = signal(false);

  /* ------------------- simulación en vivo ------------------ */
  protected readonly simulacion = signal<SimulacionPrestamo | null>(null);
  protected readonly simulando = signal(false);
  /** true cuando la API de simulación no respondió. */
  protected readonly sinSimulacion = signal(false);

  /** Temporizador del debounce: una sola petición por pausa de escritura. */
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.api.listarEmpleados('', true).subscribe({
      next: (lista) => {
        this.empleados.set(lista.filter((e) => e.activo));
        this.terminarCarga(true);
      },
      error: () => this.terminarCarga(false),
    });
    this.api.listarTiposPrestamo(true).subscribe({
      next: (lista) => {
        this.tipos.set(lista);
        this.terminarCarga(true);
      },
      error: () => this.terminarCarga(false),
    });
  }

  private exitos = 0;
  private fallos = 0;

  private terminarCarga(fallo: boolean): void {
    if (fallo) {
      this.exitos += 1;
      this.conexion.marcarEnLinea();
    } else {
      this.fallos += 1;
      this.conexion.marcarSinConexion();
    }
    if (this.exitos + this.fallos === 2) {
      this.cargando.set(false);
      this.sinBackend.set(this.fallos === 2);
    }
  }

  /* --------------------- datos derivados ------------------- */

  protected readonly tipoActual = computed(() =>
    this.tipos().find((t) => t.idTipo === this.tipoId()) ?? null,
  );

  protected readonly empleadoActual = computed(() =>
    this.empleados().find((e) => e.idEmpleado === this.empleadoId()) ?? null,
  );

  /** RN-04 (aviso visual): el monto no supera el máximo del tipo. */
  protected readonly montoExcede = computed(() => {
    const tipo = this.tipoActual();
    return !!tipo && this.monto() > Number(tipo.montoMax);
  });

  /** RN-04 (aviso visual): el plazo no supera el máximo del tipo. */
  protected readonly plazoExcede = computed(() => {
    const tipo = this.tipoActual();
    return !!tipo && this.plazo() > Number(tipo.plazoMax);
  });

  /** Total a pagar con la cuota simulada. */
  protected readonly totalPagar = computed(() => {
    const s = this.simulacion();
    return s?.cuotaMensual ? Number(s.cuotaMensual) * this.plazo() : 0;
  });

  /** Interés total que pagará el empleado. */
  protected readonly interesTotal = computed(() => {
    const total = this.totalPagar();
    return total > 0 ? total - this.monto() : 0;
  });

  /** Color del semáforo de capacidad (RN-05: tope 50 %). */
  protected readonly nivelCapacidad = computed<'ok' | 'warn' | 'danger'>(() => {
    const pct = Number(this.simulacion()?.porcentajeSalario ?? 0);
    if (pct > 50) return 'danger';
    if (pct >= 40) return 'warn';
    return 'ok';
  });

  /** Ancho de la barra de capacidad (0-100 % del salario). */
  protected readonly anchoCapacidad = computed(() =>
    Math.min(100, Math.max(2, Number(this.simulacion()?.porcentajeSalario ?? 0))),
  );

  /** true cuando la simulación dice que el préstamo es viable (RN-05). */
  protected readonly viable = computed(() => !!this.simulacion()?.valido);

  /* ----------------------- acciones ----------------------- */

  setEmpleado(valor: string): void {
    this.empleadoId.set(Number(valor) || null);
    this.programarSimulacion();
  }

  setTipo(valor: string): void {
    const id = Number(valor) || null;
    this.tipoId.set(id);
    const tipo = this.tipos().find((t) => t.idTipo === id);
    // Al elegir el tipo, el plazo se acomoda a su máximo
    if (tipo && this.plazo() > Number(tipo.plazoMax)) {
      this.plazo.set(Number(tipo.plazoMax));
    }
    this.programarSimulacion();
  }

  setMonto(valor: string): void {
    this.monto.set(Number(valor) || 0);
    this.programarSimulacion();
  }

  setPlazo(valor: string): void {
    this.plazo.set(Number(valor) || 0);
    this.programarSimulacion();
  }

  setDescuentaNomina(valor: boolean): void {
    this.descuentaNomina.set(valor);
  }

  /** Debounce: espera 350 ms a que el usuario deje de escribir. */
  private programarSimulacion(): void {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.simular(), 350);
  }

  /** Pide la simulación al backend (RN-03/04/05). */
  private simular(): void {
    const empleado = this.empleadoId();
    const tipo = this.tipoId();
    const monto = this.monto();
    const plazo = this.plazo();

    if (!empleado || !tipo || monto <= 0 || plazo <= 0) {
      this.simulacion.set(null);
      return;
    }

    this.simulando.set(true);
    this.api.simularPrestamo({ empleado, tipo, monto, plazo }, true).subscribe({
      next: (respuesta) => {
        this.simulacion.set(respuesta);
        this.simulando.set(false);
        this.sinSimulacion.set(false);
        this.conexion.marcarEnLinea();
      },
      error: () => {
        this.simulacion.set(null);
        this.simulando.set(false);
        this.sinSimulacion.set(true);
        this.conexion.marcarSinConexion();
      },
    });
  }

  /** RF-09: envía la solicitud al backend para que valide las reglas. */
  solicitar(): void {
    this.intentado.set(true);

    if (!this.empleadoId() || !this.tipoId() || this.monto() <= 0 || this.plazo() <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'Selecciona el empleado, el tipo de préstamo, el monto y el plazo.',
        confirmButtonText: 'Entendido',
      });
      return;
    }
    if (!this.viable()) {
      Swal.fire({
        icon: 'warning',
        title: 'Préstamo no viable',
        text: this.simulacion()?.mensaje ?? 'Espera la simulación antes de solicitar.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    const solicitud = {
      empleado: { idEmpleado: this.empleadoId() } as Empleado,
      tipo: { idTipo: this.tipoId() } as TipoPrestamo,
      monto: this.monto(),
      plazoMeses: this.plazo(),
      descuentaNomina: this.descuentaNomina(),
    } as Prestamo;

    this.api.solicitarPrestamo(solicitud).subscribe({
      next: (creado) => {
        Swal.fire({
          icon: 'success',
          title: 'Solicitud registrada',
          text: 'Quedó en estado «solicitado»: ahora faltan las dos firmas (RN-08).',
          confirmButtonText: 'Ver detalle',
        }).then(() => this.router.navigate(['/prestamos', creado.idPrestamo]));
      },
      // El error de negocio (400/422) lo pinta el interceptor
      error: () => {},
    });
  }
}
