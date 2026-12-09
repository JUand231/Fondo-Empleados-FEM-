import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../../services/api.service';
import { ConexionService } from '../../../services/conexion.service';
import { FirmaService, Firmante } from '../../../services/firma.service';
import { PlanPago } from '../../../models/plan-pago';
import { Prestamo } from '../../../models/prestamo';

/**
 * Detalle del préstamo: datos, tabla de amortización (RF-11) y los dos
 * bloques de firma digital (RF-17 a RF-20).
 *
 * El avance de firmas lo guarda FirmaService (modo demo): al pulsar
 * "Enviar código" se navega a /firmar con el documento, el firmante y la
 * pantalla de origen, y al validar el OTP se regresa aquí con la firma
 * puesta. RN-08: solo con las DOS firmas el préstamo queda aprobado.
 */
@Component({
  selector: 'app-prestamo-detalle',
  imports: [RouterLink, CurrencyPipe, DatePipe, NgClass],
  styleUrl: './prestamo-detalle.page.css',
  templateUrl: './prestamo-detalle.page.html',
})
export class PrestamoDetallePage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly conexion = inject(ConexionService);
  protected readonly firmas = inject(FirmaService);

  protected readonly prestamo = signal<Prestamo | null>(null);
  protected readonly plan = signal<PlanPago[]>([]);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);

  private id = 0;
  private restantes = 2;
  private fallos = 0;

  ngOnInit(): void {
    this.ruta.params.subscribe((params) => {
      this.id = Number(params['id']);
      this.cargando.set(true);
      this.sinBackend.set(false);
      this.restantes = 2;
      this.fallos = 0;
      this.cargar();
    });
  }

  private cargar(): void {
    this.api.obtenerPrestamo(this.id, true).subscribe({
      next: (prestamo) => {
        this.prestamo.set(prestamo);
        this.terminar(true);
      },
      error: () => this.terminar(false),
    });

    this.api.planDePagos(this.id, true).subscribe({
      next: (filas) => {
        this.plan.set(filas);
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

  /* ------------------------- datos -------------------------- */

  protected readonly titulo = computed(() => {
    const p = this.prestamo();
    if (!p) return 'Préstamo';
    return `Préstamo #${p.idPrestamo} · ${p.tipo?.nombre ?? ''}`;
  });

  /** Cuotas pagadas / total (barra de progreso del plan). */
  protected readonly cuotasPagadas = computed(
    () => this.plan().filter((f) => f.estado === 'pagado').length,
  );

  protected readonly porcentajePagado = computed(() => {
    const total = this.plan().length;
    return total > 0 ? Math.round((this.cuotasPagadas() / total) * 100) : 0;
  });

  protected readonly totalInteres = computed(() =>
    this.plan().reduce((suma, f) => suma + Number(f.interes ?? 0), 0),
  );

  protected readonly totalAbono = computed(() =>
    this.plan().reduce((suma, f) => suma + Number(f.abono ?? 0), 0),
  );

  protected readonly totalCuota = computed(() =>
    this.plan().reduce((suma, f) => suma + Number(f.cuota ?? 0), 0),
  );

  /** RN-08: true cuando las dos firmas están puestas. */
  protected readonly aprobado = computed(
    () => !!this.prestamo() && this.firmas.aprobado('prestamo', this.id),
  );

  /* ------------------------- firma -------------------------- */

  firmo(firmante: Firmante): boolean {
    return this.firmas.firmo('prestamo', this.id, firmante);
  }

  fechaDe(firmante: Firmante): string {
    const firma = this.firmas
      .firmasDe('prestamo', this.id)
      .find((f) => f.firmante === firmante);
    return firma?.firmadoEl ?? '';
  }

  contador(): number {
    return this.firmas.contador('prestamo', this.id);
  }

  /** Navega a la pantalla OTP indicando dónde regresar. */
  firmar(firmante: Firmante): void {
    this.router.navigate(['/firmar'], {
      queryParams: {
        doc: 'prestamo',
        ref: this.id,
        firmante,
        volver: `/prestamos/${this.id}`,
      },
    });
  }

  /** RF-24: el PDF se genera en el backend (PdfService con OpenPDF). */
  descargarPdf(): void {
    Swal.fire({
      icon: 'info',
      title: 'Pagaré en PDF',
      text: 'La exportación del documento firmado (RF-24) se habilita cuando esté implementado PdfService en el backend.',
      confirmButtonText: 'Entendido',
    });
  }
}
