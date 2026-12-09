import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Cuota, Prestamo } from '../core/models';
import { etiquetaEstado, iniciales } from '../core/estados';
import { money } from '../core/finanzas';

@Component({
  selector: 'app-prestamo-detalle',
  imports: [RouterLink],
  styleUrl: './prestamo-detalle.page.scss',
  templateUrl: './prestamo-detalle.page.html',
})
export class PrestamoDetallePage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);
  private ruta = inject(ActivatedRoute);

  protected prestamo = signal<Prestamo | null>(null);
  protected cuotas = signal<Cuota[]>([]);

  protected readonly money = money;
  protected readonly iniciales = iniciales;
  protected readonly etiquetaEstado = etiquetaEstado;

  ngOnInit(): void {
    const id = Number(this.ruta.snapshot.paramMap.get('id'));
    this.api.prestamo(id).subscribe((p) => this.prestamo.set(p ?? null));
    this.api.planPago(id).subscribe((c) => this.cuotas.set(c));
  }

  protected get totalInteres(): number {
    return this.cuotas().reduce((s, c) => s + c.interes, 0);
  }

  protected get totalAPagar(): number {
    return this.cuotas().reduce((s, c) => s + c.cuota, 0);
  }

  protected get saldoActual(): number {
    const p = this.prestamo();
    if (!p) return 0;
    const ultima = this.cuotas()[this.cuotas().length - 1];
    const pagadas = this.cuotas().filter((c) => c.estado === 'pagado');
    const abonado = pagadas.reduce((s, c) => s + c.abono, 0);
    return ultima ? p.monto - abonado : p.monto;
  }

  protected firmasDe(p: Prestamo): number {
    return p.firmas.filter((f) => f.estado === 'firmada').length;
  }

  firmar(p: Prestamo, firmante: 'EMPLEADO' | 'GERENTE'): void {
    this.api.enviarOtp('prestamo', p.idPrestamo, firmante).subscribe(() => {
      this.ui.success(
        `Código enviado al ${firmante === 'EMPLEADO' ? 'empleado' : 'gerente'}. Ve a la pantalla de firma.`
      );
    });
  }

  descargarPdf(): void {
    this.ui.info('Generando pagaré con OpenPDF… se descargará en unos segundos.');
  }
}
