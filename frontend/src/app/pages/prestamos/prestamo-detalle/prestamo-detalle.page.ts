import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../../services/api.service';
import { ConexionService } from '../../../services/conexion.service';
import { EstadoFirmas, Firmante } from '../../../models/firma';
import { PlanPago } from '../../../models/plan-pago';
import { Prestamo } from '../../../models/prestamo';

/**
 * Detalle del préstamo: datos, tabla de amortización (RF-11) y los dos
 * bloques de firma digital (RF-17 a RF-20).
 *
 * El estado de las firmas vive en el BACKEND (GET /api/prestamos/{id}/firmas):
 * al pulsar "Enviar código" se navega a /firmar con el documento, el firmante
 * y la pantalla de origen, y al validar el OTP se regresa aquí y se recarga.
 * RN-08: solo con las DOS firmas el préstamo queda aprobado.
 *
 * RF-12: el descuento por nómina (libranza) se marca/desmarca con
 * PATCH /api/prestamos/{id}/descuento-nomina.
 * RF-24: el pagaré en PDF lo genera el backend (PdfService con OpenPDF).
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

  protected readonly prestamo = signal<Prestamo | null>(null);
  protected readonly plan = signal<PlanPago[]>([]);
  protected readonly firmas = signal<EstadoFirmas | null>(null);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);
  /** true mientras el backend confirma el cambio de libranza (RF-12). */
  protected readonly guardandoLibranza = signal(false);

  private id = 0;
  private restantes = 3;
  private fallos = 0;

  ngOnInit(): void {
    this.ruta.params.subscribe((params) => {
      this.id = Number(params['id']);
      this.cargando.set(true);
      this.sinBackend.set(false);
      this.restantes = 3;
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

    this.api.estadoFirmas(this.id, true).subscribe({
      next: (estado) => {
        this.firmas.set(estado);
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
      this.sinBackend.set(this.fallos === 3);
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

  /** RN-08: true cuando el backend confirma las dos firmas. */
  protected readonly aprobado = computed(() => this.firmas()?.aprobado === true);

  /* ------------------------- firma -------------------------- */

  firmo(firmante: Firmante): boolean {
    const f = this.firmas();
    return firmante === 'empleado' ? f?.firmoEmpleado === true : f?.firmoGerente === true;
  }

  /** Fecha/hora en que el firmante registró su firma (RF-16). */
  fechaDe(firmante: Firmante): string {
    const firma = this.firmas()?.firmas.find(
      (f) => f.firmante === firmante && f.estado === 'firmado',
    );
    if (!firma?.firmadoEl) return '';
    return String(firma.firmadoEl).replace('T', ' ').slice(0, 16);
  }

  /** Firmas puestas / 2. */
  contador(): number {
    return (this.firmas()?.firmoEmpleado ? 1 : 0) + (this.firmas()?.firmoGerente ? 1 : 0);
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

  /* ------------------------ libranza (RF-12) --------------- */

  /** Marca o desmarca el descuento por nómina sin tocar nada más. */
  alternarLibranza(): void {
    const p = this.prestamo();
    if (!p || this.guardandoLibranza()) return;
    const nuevo = !p.descuentaNomina;

    this.guardandoLibranza.set(true);
    this.api.cambiarDescuentoNomina(this.id, nuevo).subscribe({
      next: (actualizado) => {
        this.prestamo.set(actualizado);
        this.guardandoLibranza.set(false);
        this.conexion.marcarEnLinea();
        Swal.fire({
          icon: 'success',
          title: nuevo ? 'Libranza activada' : 'Libranza desactivada',
          text: nuevo
            ? 'Este préstamo se descontará por nómina en los períodos siguientes.'
            : 'Este préstamo ya no se descuentará por nómina.',
          confirmButtonText: 'Entendido',
        });
      },
      error: () => {
        this.guardandoLibranza.set(false);
        this.conexion.marcarSinConexion();
      },
    });
  }

  /* ------------------------ PDF (RF-24) -------------------- */

  /**
   * RF-24: descarga el pagaré generado por el backend
   * (GET /api/prestamos/{id}/pagare → blob PDF).
   */
  descargarPdf(): void {
    this.api.descargarPagare(this.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `pagare-prestamo-${this.id}.pdf`;
        enlace.click();
        URL.revokeObjectURL(url);
        this.conexion.marcarEnLinea();
      },
      error: () => {
        this.conexion.marcarSinConexion();
        Swal.fire({
          icon: 'error',
          title: 'No se pudo generar el PDF',
          text: 'El backend no respondió. Verifica que Spring Boot esté corriendo en http://localhost:8080.',
          confirmButtonText: 'Entendido',
        });
      },
    });
  }
}
