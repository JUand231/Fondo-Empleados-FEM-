import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Afiliacion, Prestamo } from '../core/models';
import { iniciales } from '../core/estados';
import { money, round2 } from '../core/finanzas';

interface FilaNomina {
  id: number;
  nombre: string;
  documento: string;
  aporte: number;
  cuotas: number;
  total: number;
}

/**
 * RF-21 · RF-22 · RF-23 — Generación de descuentos por nómina
 * (aportes del fondo + cuotas de préstamos vigentes).
 */
@Component({
  selector: 'app-nomina',
  imports: [FormsModule, RouterLink],
  styleUrl: './nomina.page.scss',
  templateUrl: './nomina.page.html',
})
export class NominaPage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);

  protected periodo = signal('2026-12');
  protected filas = signal<FilaNomina[]>([]);
  protected generando = signal(false);
  protected cargando = signal(true);

  protected readonly money = money;
  protected readonly iniciales = iniciales;

  private afiliaciones: Afiliacion[] = [];
  private prestamos: Prestamo[] = [];
  private cargados = 0;

  ngOnInit(): void {
    this.api.afiliaciones().subscribe((a) => {
      this.afiliaciones = a;
      this.marcarListo();
    });
    this.api.prestamos().subscribe((p) => {
      this.prestamos = p;
      this.marcarListo();
    });
  }

  private marcarListo(): void {
    this.cargados += 1;
    if (this.cargados >= 2) this.cargando.set(false);
  }

  protected get totalAportes(): number {
    return round2(this.filas().reduce((s, f) => s + f.aporte, 0));
  }

  protected get totalCuotas(): number {
    return round2(this.filas().reduce((s, f) => s + f.cuotas, 0));
  }

  protected get totalDescuentos(): number {
    return round2(this.filas().reduce((s, f) => s + f.total, 0));
  }

  generar(): void {
    if (this.cargando()) {
      this.ui.error('Espera un momento: todavía se cargan los afiliados y los préstamos.');
      return;
    }
    if (this.afiliaciones.length === 0) {
      this.ui.error('No hay afiliados al fondo: no se puede generar la nómina.');
      return;
    }

    const ok = window.confirm(
      `¿Generar los descuentos del periodo ${this.periodo()}? Se crearán registros de aporte y cuota por empleado.`
    );
    if (!ok) return;

    this.generando.set(true);

    // RN-09 · un descuento por empleado y periodo: aportes + cuotas vigentes
    const mapa = new Map<number, FilaNomina>();

    for (const a of this.afiliaciones) {
      mapa.set(a.empleado.idEmpleado, {
        id: a.empleado.idEmpleado,
        nombre: `${a.empleado.nombres} ${a.empleado.apellidos}`,
        documento: a.empleado.documento,
        aporte: a.aporteMensual,
        cuotas: 0,
        total: a.aporteMensual,
      });
    }

    for (const p of this.prestamos) {
      if (p.estado !== 'en_pago' && p.estado !== 'aprobado') continue;
      const fila = mapa.get(p.empleado.idEmpleado);
      if (!fila) continue;
      fila.cuotas = round2(fila.cuotas + p.cuotaMensual);
      fila.total = round2(fila.aporte + fila.cuotas);
    }

    const list = [...mapa.values()].filter((f) => f.total > 0);

    setTimeout(() => {
      this.filas.set(list);
      this.generando.set(false);
      this.ui.success(`Nómina ${this.periodo()} generada: ${list.length} empleados, ${money(this.totalDescuentos)} en descuentos.`);
    }, 600);
  }
}
