import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { EstadoPrestamo, Prestamo } from '../core/models';
import { etiquetaEstado, iniciales } from '../core/estados';
import { money } from '../core/finanzas';

@Component({
  selector: 'app-prestamos',
  imports: [FormsModule, RouterLink],
  styleUrl: './prestamos.page.scss',
  templateUrl: './prestamos.page.html',
})
export class PrestamosPage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);

  protected todos = signal<Prestamo[]>([]);
  protected cargando = signal(true);
  protected estado = signal<EstadoPrestamo | ''>('');
  protected busqueda = signal('');

  protected readonly money = money;
  protected readonly iniciales = iniciales;
  protected readonly etiquetaEstado = etiquetaEstado;

  readonly estados: { valor: EstadoPrestamo | ''; etiqueta: string }[] = [
    { valor: '', etiqueta: 'Todos' },
    { valor: 'solicitado', etiqueta: 'Solicitados' },
    { valor: 'aprobado', etiqueta: 'Aprobados' },
    { valor: 'en_pago', etiqueta: 'En pago' },
    { valor: 'pagado', etiqueta: 'Pagados' },
  ];

  ngOnInit(): void {
    this.api.prestamos().subscribe((list) => {
      this.todos.set(list);
      this.cargando.set(false);
    });
  }

  protected get visibles(): Prestamo[] {
    const q = this.busqueda().trim().toLowerCase();
    return this.todos().filter(
      (p) =>
        (!this.estado() || p.estado === this.estado()) &&
        (!q ||
          p.empleado.nombres.toLowerCase().includes(q) ||
          p.empleado.apellidos.toLowerCase().includes(q) ||
          String(p.idPrestamo).includes(q))
    );
  }

  protected firmasDe(p: Prestamo): number {
    return p.firmas.filter((f) => f.estado === 'firmada').length;
  }

  enviarCodigo(p: Prestamo): void {
    if (this.firmasDe(p) === 2) {
      this.ui.info('Este préstamo ya tiene las dos firmas.');
      return;
    }
    this.ui.info(`Código OTP enviado a ${p.empleado.nombres} ${p.empleado.apellidos}.`);
  }
}
