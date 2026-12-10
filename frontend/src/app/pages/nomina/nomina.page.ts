import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { Afiliacion } from '../../models/afiliacion';
import { FilaReporteNomina, ReporteNomina, ResumenNomina } from '../../models/nomina';
import { Prestamo } from '../../models/prestamo';

/** Fila de la vista previa (mismos campos que el reporte del backend). */
interface FilaNomina {
  idEmpleado?: number;
  nombre: string;
  documento: string;
  aporte: number;
  /** Monto de cuotas descontado en el período. */
  cuotas: number;
  total: number;
}

/**
 * Nómina (RF-21, RF-22):
 *  - vista previa local de lo que se descontará (aportes + cuotas);
 *  - POST /api/nomina/generar        → genera los descuentos (RF-21);
 *  - GET  /api/nomina/{periodo}/reporte → descuentos por empleado (RF-22).
 *
 * RN-09: solo entran los préstamos APROBADOS (y en pago) que descuentan por
 * nómina; las solicitudes pendientes de firma no descuentan nada.
 *
 * El backend es idempotente: un período generado dos veces responde 400
 * (el interceptor lo muestra con SweetAlert2), por eso el botón se
 * desactiva cuando el reporte ya tiene filas.
 */
@Component({
  selector: 'app-nomina',
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './nomina.page.css',
  templateUrl: './nomina.page.html',
})
export class NominaPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly conexion = inject(ConexionService);

  protected readonly afiliaciones = signal<Afiliacion[]>([]);
  protected readonly prestamos = signal<Prestamo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);

  /** Período en curso ('AAAA-MM'). */
  protected readonly periodo = signal<string>(new Date().toISOString().slice(0, 7));
  /** Reporte real del backend para el período (RF-22); null = sin generar. */
  protected readonly reporte = signal<ReporteNomina | null>(null);
  /** true mientras el backend genera los descuentos. */
  protected readonly generando = signal(false);

  /** true cuando el período ya tiene descuentos generados en la BD. */
  protected readonly yaGenerado = computed(
    () => (this.reporte()?.empleados.length ?? 0) > 0,
  );

  /** Peticiones que faltan por responder (afiliaciones + préstamos). */
  private restantes = 2;
  private fallos = 0;

  ngOnInit(): void {
    this.api.listarAfiliaciones(true).subscribe({
      next: (lista) => {
        this.afiliaciones.set(lista.filter((a) => a.activo));
        this.terminar(true);
      },
      error: () => this.terminar(false),
    });
    this.api.listarPrestamos(true).subscribe({
      next: (lista) => {
        this.prestamos.set(lista);
        this.terminar(true);
      },
      error: () => this.terminar(false),
    });
    this.cargarReporte();
  }

  private terminar(exito: boolean): void {
    if (exito) {
      this.conexion.marcarEnLinea();
    } else {
      this.fallos += 1;
      this.conexion.marcarSinConexion();
    }
    this.restantes -= 1;
    if (this.restantes <= 0) {
      this.cargando.set(false);
      this.sinBackend.set(this.fallos === 2);
    }
  }

  /** RF-22: lee el reporte generado del período en la BD. */
  private cargarReporte(): void {
    this.api.reporteNomina(this.periodo(), true).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.conexion.marcarEnLinea();
      },
      // 400 = período aún no generado (o formato inválido): no es un error
      // de conexión, simplemente todavía no hay descuentos en la BD.
      error: () => this.reporte.set(null),
    });
  }

  /* ------------------------ vista previa -------------------- */

  /** RN-09: cuotas que descuentan por nómina en este período. */
  private cuotasDe(idEmpleado?: number): { cantidad: number; total: number } {
    const cuotas = this.prestamos().filter(
      (p) =>
        p.empleado?.idEmpleado === idEmpleado &&
        p.descuentaNomina &&
        (p.estado === 'aprobado' || p.estado === 'en_pago'),
    );
    return {
      cantidad: cuotas.length,
      total: cuotas.reduce((suma, p) => suma + Number(p.cuotaMensual ?? 0), 0),
    };
  }

  /** Descuento proyectado de cada afiliado (vista previa local). */
  protected readonly vistaPrevia = computed<FilaNomina[]>(() =>
    this.afiliaciones().map((a) => {
      const cuotas = this.cuotasDe(a.empleado?.idEmpleado);
      const aporte = Number(a.aporteMensual ?? 0);
      return {
        idEmpleado: a.empleado?.idEmpleado,
        nombre: `${a.empleado?.nombres ?? ''} ${a.empleado?.apellidos ?? ''}`.trim(),
        documento: String(a.empleado?.documento ?? ''),
        aporte,
        cuotas: cuotas.total,
        total: aporte + cuotas.total,
      };
    }),
  );

  /**
   * Filas a mostrar: el reporte REAL del backend cuando el período ya fue
   generado; mientras tanto, la vista previa local.
   */
  protected readonly filas = computed<FilaNomina[]>(() => {
    const reporte = this.reporte();
    if (reporte && reporte.empleados.length > 0) {
      return reporte.empleados.map((f: FilaReporteNomina) => ({
        idEmpleado: f.idEmpleado,
        nombre: f.nombre,
        documento: f.documento,
        aporte: Number(f.aporte ?? 0),
        cuotas: Number(f.cuotas ?? 0),
        total: Number(f.total ?? 0),
      }));
    }
    return this.vistaPrevia();
  });

  protected readonly totalAportes = computed(() =>
    this.filas().reduce((suma, f) => suma + f.aporte, 0),
  );

  protected readonly totalCuotas = computed(() =>
    this.filas().reduce((suma, f) => suma + f.cuotas, 0),
  );

  protected readonly totalDescuentos = computed(() =>
    this.filas().reduce((suma, f) => suma + f.total, 0),
  );

  protected readonly conCuotas = computed(() => this.filas().filter((f) => f.cuotas > 0).length);

  /* ------------------------- acciones ---------------------- */

  setPeriodo(valor: string): void {
    this.periodo.set(valor || new Date().toISOString().slice(0, 7));
    this.cargarReporte();
  }

  /** RF-21: genera los descuentos del período con confirmación. */
  generar(): void {
    if (this.yaGenerado()) {
      Swal.fire({
        icon: 'info',
        title: `El período ${this.periodo()} ya fue generado`,
        text: 'No se duplican los descuentos: cada período se genera una sola vez (idempotencia del backend).',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    Swal.fire({
      icon: 'question',
      title: 'Generar descuentos de nómina',
      text: `Se descontarán aportes y cuotas por ${this.totalDescuentos().toLocaleString('es-CO')} pesos en el período ${this.periodo()}.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, generar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;

      this.generando.set(true);
      this.api.generarNomina(this.periodo()).subscribe({
        next: (resumen: ResumenNomina) => {
          this.generando.set(false);
          this.conexion.marcarEnLinea();
          this.cargarReporte();
          Swal.fire({
            icon: 'success',
            title: 'Nómina generada',
            text: `${resumen.totalDescuentos} descuentos (${resumen.aportes} aportes + ${resumen.cuotas} cuotas) por $${Number(resumen.totalRecaudado).toLocaleString('es-CO')}.`,
            confirmButtonText: 'Continuar',
          });
        },
        error: () => {
          this.generando.set(false);
          this.conexion.marcarSinConexion();
        },
      });
    });
  }

  /** Iniciales del empleado para el avatar. */
  iniciales(fila: FilaNomina): string {
    const partes = fila.nombre.split(' ').filter(Boolean);
    if (partes.length === 0) return '??';
    const primera = partes[0].charAt(0);
    const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    return (primera + ultima).toUpperCase();
  }
}
