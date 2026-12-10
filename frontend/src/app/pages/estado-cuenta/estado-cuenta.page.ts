import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { EstadoCuenta } from '../../models/estado-cuenta';

/**
 * Pantalla RF-07 — Estado de cuenta del afiliado.
 *
 * GET /api/afiliaciones/empleado/{id}/estado-cuenta devuelve:
 *   saldo de ahorro, aportes históricos y préstamos vigentes.
 *
 * También pinta la capacidad de endeudamiento (RN-05): aporte mensual +
 * cuotas no puede superar el 50 % del salario.
 */
@Component({
  selector: 'app-estado-cuenta',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  styleUrl: './estado-cuenta.page.css',
  templateUrl: './estado-cuenta.page.html',
})
export class EstadoCuentaPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly ruta = inject(ActivatedRoute);
  protected readonly conexion = inject(ConexionService);

  protected readonly cuenta = signal<EstadoCuenta | null>(null);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);
  protected readonly sinAfiliacion = signal(false);

  private idEmpleado = 0;

  ngOnInit(): void {
    this.ruta.params.subscribe((params) => {
      this.idEmpleado = Number(params['id']);
      this.recargar();
    });
  }

  /** Carga el estado de cuenta del empleado de la ruta. */
  recargar(): void {
    this.cargando.set(true);
    this.sinBackend.set(false);

    this.api.estadoCuenta(this.idEmpleado, true).subscribe({
      next: (cuenta) => {
        this.cuenta.set(cuenta);
        this.sinAfiliacion.set(!cuenta.afiliacion);
        this.cargando.set(false);
        this.conexion.marcarEnLinea();
      },
      error: () => {
        this.cargando.set(false);
        this.sinBackend.set(true);
        this.conexion.marcarSinConexion();
      },
    });
  }

  /* ------------------------- datos ------------------------- */

  protected readonly empleado = computed(() => this.cuenta()?.empleado ?? null);

  protected readonly titulo = computed(() => {
    const e = this.empleado();
    return e ? `${e.nombres} ${e.apellidos}` : 'Estado de cuenta';
  });

  protected readonly saldoAhorro = computed(() => Number(this.cuenta()?.saldoAhorro ?? 0));

  protected readonly totalAportes = computed(() => Number(this.cuenta()?.totalAportes ?? 0));

  protected readonly aporteMensual = computed(() => Number(this.cuenta()?.aporteMensual ?? 0));

  protected readonly cuotasVigentes = computed(
    () => Number(this.cuenta()?.cuotaMensualTotal ?? 0),
  );

  /** RN-05: aporte + cuotas contra el 50 % del salario. */
  protected readonly cargaMensual = computed(() => this.aporteMensual() + this.cuotasVigentes());

  protected readonly limite50 = computed(() => Math.round((this.empleado()?.salario ?? 0) / 2));

  protected readonly porcentajeCarga = computed(() => {
    const limite = this.limite50();
    if (!limite) return 0;
    return Math.min(100, Math.round((this.cargaMensual() / limite) * 100));
  });

  /** true cuando aporte + cuotas superan el 50 % (RN-05 rechazaría). */
  protected readonly superaLimite = computed(() => this.cargaMensual() > this.limite50());

  protected readonly aportes = computed(() => this.cuenta()?.aportes ?? []);

  protected readonly prestamosVigentes = computed(() => this.cuenta()?.prestamosVigentes ?? []);

  /** Iniciales del empleado para el avatar. */
  protected readonly iniciales = computed(() => {
    const e = this.empleado();
    if (!e) return '??';
    const primera = e.nombres?.charAt(0) ?? '';
    const ultima = e.apellidos?.charAt(0) ?? '';
    return (primera + ultima).toUpperCase();
  });
}
