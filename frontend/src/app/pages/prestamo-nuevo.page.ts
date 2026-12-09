import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Empleado, TipoPrestamo } from '../core/models';
import { capacidadMaxima, money, round2 } from '../core/finanzas';

/**
 * RF-09 · RF-10 · RN-02 · RN-03 · RN-04 · RN-05
 * Simulador de cuota en vivo + semáforo de capacidad de endeudamiento.
 */
@Component({
  selector: 'app-prestamo-nuevo',
  imports: [FormsModule, RouterLink],
  styleUrl: './prestamo-nuevo.page.scss',
  templateUrl: './prestamo-nuevo.page.html',
})
export class PrestamoNuevoPage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);
  private router = inject(Router);

  protected tipos = signal<TipoPrestamo[]>([]);
  protected empleados = signal<Empleado[]>([]);

  protected tipoId = signal(1);
  protected empleadoId = signal(1);
  protected monto = signal(10000000);
  protected plazo = signal(24);

  protected readonly money = money;
  protected readonly Math = Math;

  ngOnInit(): void {
    this.api.tiposPrestamo().subscribe((t) => this.tipos.set(t));
    this.api.empleados().subscribe((e) => this.empleados.set(e.filter((x) => x.activo)));
  }

  protected get tipo(): TipoPrestamo | undefined {
    return this.tipos().find((t) => t.idTipo === this.tipoId()) ?? this.tipos()[0];
  }

  protected get empleado(): Empleado | undefined {
    return this.empleados().find((e) => e.idEmpleado === this.empleadoId()) ?? this.empleados()[0];
  }

  protected get cuota(): number {
    if (!this.tipo) return 0;
    return this.api.simular(this.monto(), this.plazo(), this.tipo.tasaAnual);
  }

  protected get totalPagar(): number {
    return round2(this.cuota * this.plazo());
  }

  protected get interesTotal(): number {
    return round2(this.totalPagar - this.monto());
  }

  /** % del salario que se llevaría la cuota. */
  protected get pctSalario(): number {
    const s = this.empleado?.salario ?? 0;
    return s > 0 ? (this.cuota / s) * 100 : 0;
  }

  protected get capacidad(): number {
    return capacidadMaxima(this.empleado?.salario ?? 0);
  }

  /** RN-05 · semáforo: verde < 25 %, amarillo 25–35 %, rojo > 35 %. */
  protected get semaforo(): 'ok' | 'warn' | 'danger' {
    if (this.pctSalario > 35) return 'danger';
    if (this.pctSalario > 25) return 'warn';
    return 'ok';
  }

  protected get mensajeSemaforo(): string {
    if (this.semaforo === 'danger')
      return `Supera el límite del 35 %: la cuota excede la capacidad de endeudamiento (RN-05).`;
    if (this.semaforo === 'warn')
      return `Estás en el rango limite: la cuota usa el ${this.pctSalario.toFixed(1)} % del salario.`;
    return `Capacidad saludable: la cuota usa solo el ${this.pctSalario.toFixed(1)} % del salario.`;
  }

  protected get excedeMonto(): boolean {
    return !!this.tipo && this.monto() > this.tipo.montoMaximo;
  }

  protected get excedePlazo(): boolean {
    return !!this.tipo && this.plazo() > this.tipo.plazoMaximo;
  }

  onTipo(valor: number): void {
    this.tipoId.set(+valor);
    const t = this.tipos().find((x) => x.idTipo === +valor);
    if (t) {
      if (this.monto() > t.montoMaximo) this.monto.set(t.montoMaximo);
      if (this.plazo() > t.plazoMaximo) this.plazo.set(t.plazoMaximo);
    }
  }

  solicitar(): void {
    if (!this.tipo || !this.empleado) return;

    if (this.excedeMonto) {
      this.ui.error(`El monto supera el máximo de ${this.tipo.nombre}: ${money(this.tipo.montoMaximo)} (RN-02).`);
      return;
    }
    if (this.excedePlazo) {
      this.ui.error(`El plazo supera el máximo permitido: ${this.tipo.plazoMaximo} meses (RN-02).`);
      return;
    }
    if (this.semaforo === 'danger') {
      this.ui.error('La solicitud no cumple la capacidad de endeudamiento (RN-05).');
      return;
    }

    this.api
      .solicitarPrestamo({
        monto: this.monto(),
        plazoMeses: this.plazo(),
        tasaAnual: this.tipo.tasaAnual,
        cuotaMensual: this.cuota,
      })
      .subscribe(() => {
        this.ui.success('Solicitud creada: queda PENDIENTE de firma del empleado y de la gerente.');
        this.router.navigate(['/prestamos']);
      });
  }
}
