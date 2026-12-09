import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { Afiliacion } from '../../models/afiliacion';
import { Prestamo } from '../../models/prestamo';

/** Fila de la vista previa de descuentos por empleado. */
interface FilaNomina {
  idEmpleado?: number;
  nombre: string;
  documento: string;
  aporte: number;
  cuotas: number;
  totalCuotas: number;
  total: number;
}

/** Clave local de los períodos ya generados (mientras no exista la BD). */
const CLAVE_LOCAL = 'fem.nomina.generados';

/**
 * Nómina (RF-21, RF-22):
 *  - vista previa de lo que se descontará en el período (aportes + cuotas);
 *  - generación de los descuentos con confirmación.
 *
 * RN-09: solo entran los préstamos APROBADOS (y en pago) que descuentan por
 * nómina; las solicitudes pendientes de firma no descuentan nada.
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
  /** Períodos que ya fueron generados (persistidos en el navegador). */
  protected readonly generados = signal<string[]>(NominaPage.leerGenerados());
  /** true si el período actual ya fue generado. */
  protected readonly yaGenerado = computed(() => this.generados().includes(this.periodo()));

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

  /** Descuento proyectado de cada afiliado en el período. */
  protected readonly filas = computed<FilaNomina[]>(() =>
    this.afiliaciones().map((a) => {
      const cuotas = this.cuotasDe(a.empleado?.idEmpleado);
      const aporte = Number(a.aporteMensual ?? 0);
      return {
        idEmpleado: a.empleado?.idEmpleado,
        nombre: `${a.empleado?.nombres ?? ''} ${a.empleado?.apellidos ?? ''}`.trim(),
        documento: String(a.empleado?.documento ?? ''),
        aporte,
        cuotas: cuotas.cantidad,
        totalCuotas: cuotas.total,
        total: aporte + cuotas.total,
      };
    }),
  );

  protected readonly totalAportes = computed(() =>
    this.filas().reduce((suma, f) => suma + f.aporte, 0),
  );

  protected readonly totalCuotas = computed(() =>
    this.filas().reduce((suma, f) => suma + f.totalCuotas, 0),
  );

  protected readonly totalDescuentos = computed(() =>
    this.filas().reduce((suma, f) => suma + f.total, 0),
  );

  protected readonly conCuotas = computed(() => this.filas().filter((f) => f.cuotas > 0).length);

  /* ------------------------- acciones ---------------------- */

  setPeriodo(valor: string): void {
    this.periodo.set(valor || new Date().toISOString().slice(0, 7));
  }

  /** RF-21: genera los descuentos del período con confirmación. */
  generar(): void {
    if (this.yaGenerado()) {
      Swal.fire({
        icon: 'info',
        title: `El período ${this.periodo()} ya fue generado`,
        text: 'No se duplican los descuentos: cada período se genera una sola vez.',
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

      const lista = [...this.generados(), this.periodo()];
      this.generados.set(lista);
      try {
        localStorage.setItem(CLAVE_LOCAL, JSON.stringify(lista));
      } catch {
        // sin almacenamiento local no se rompe nada
      }

      Swal.fire({
        icon: 'success',
        title: 'Nómina generada',
        text: `Los descuentos del período ${this.periodo()} quedaron listos para reportar (RF-22).`,
        confirmButtonText: 'Continuar',
      });
    });
  }

  /** Lee los períodos ya generados desde el navegador. */
  private static leerGenerados(): string[] {
    try {
      const crudo = localStorage.getItem(CLAVE_LOCAL);
      return crudo ? (JSON.parse(crudo) as string[]) : [];
    } catch {
      return [];
    }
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
