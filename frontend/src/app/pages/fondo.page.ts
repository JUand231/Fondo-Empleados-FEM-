import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Afiliacion, Empleado } from '../core/models';
import { iniciales } from '../core/estados';
import { money } from '../core/finanzas';

/** RF-05 · RF-06 · RF-07 — Afiliación y aportes del fondo. */
@Component({
  selector: 'app-fondo',
  imports: [FormsModule, RouterLink],
  styleUrl: './fondo.page.scss',
  templateUrl: './fondo.page.html',
})
export class FondoPage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);

  protected afiliaciones = signal<Afiliacion[]>([]);
  protected empleados = signal<Empleado[]>([]);
  protected cargando = signal(true);

  protected empleadoId = signal(0);
  protected periodo = signal('2026-12');
  protected monto = signal(120000);

  protected readonly money = money;
  protected readonly iniciales = iniciales;

  ngOnInit(): void {
    this.api.afiliaciones().subscribe((a) => {
      this.afiliaciones.set(a);
      this.empleadoId.set(a[0]?.empleado.idEmpleado ?? 0);
      this.cargando.set(false);
    });
    this.api.empleados().subscribe((e) => this.empleados.set(e.filter((x) => x.activo)));
  }

  protected get totalAhorro(): number {
    return this.afiliaciones().reduce((s, a) => s + a.saldoAhorro, 0);
  }

  protected get aportePromedio(): number {
    const list = this.afiliaciones();
    return list.length ? Math.round(list.reduce((s, a) => s + a.aporteMensual, 0) / list.length) : 0;
  }

  registrar(): void {
    const afiliado = this.afiliaciones().find((a) => a.empleado.idEmpleado === this.empleadoId());
    if (!afiliado) {
      this.ui.error('Selecciona un empleado afiliado para registrar el aporte.');
      return;
    }
    if (this.monto() <= 0) {
      this.ui.error('El aporte debe ser mayor a cero.');
      return;
    }

    this.afiliaciones.update((list) =>
      list.map((a) =>
        a.idAfiliacion === afiliado.idAfiliacion
          ? { ...a, saldoAhorro: a.saldoAhorro + this.monto() }
          : a
      )
    );
    this.ui.success(
      `Aporte de ${money(this.monto())} registrado para ${afiliado.empleado.nombres} ${afiliado.empleado.apellidos} (${this.periodo()}).`
    );
  }
}
