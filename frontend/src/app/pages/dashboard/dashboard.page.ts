import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { Afiliacion } from '../../models/afiliacion';
import { Empleado } from '../../models/empleado';
import { Prestamo } from '../../models/prestamo';

/**
 * Pantalla inicial — Dashboard del FEM.
 *
 * Resume en una sola vista lo que hoy está repartido en hojas de cálculo:
 * cuántos afiliados hay, cuánto dinero tiene el fondo, cuánta cartera está
 * vigente y qué documentos esperan firma.
 *
 * Las peticiones van SILENCIOSAS (cabecera X-Silencioso): si el backend
 * está apagado la pantalla no lanza alertas, muestra un aviso y deja los
 * indicadores en cero. El estado real se publica en ConexionService y lo
 * refleja la barra superior.
 */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './dashboard.page.css',
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly conexion = inject(ConexionService);

  /** Avance de firmas de los préstamos en 'solicitado' (id → 0/1/2). */
  private readonly avanceFirmas = signal<Map<number, number>>(new Map());

  /** Datos crudos de las tres fuentes. */
  protected readonly empleados = signal<Empleado[]>([]);
  protected readonly afiliaciones = signal<Afiliacion[]>([]);
  protected readonly prestamos = signal<Prestamo[]>([]);

  /** true mientras responden las tres peticiones. */
  protected readonly cargando = signal(true);
  /** true cuando NINGUNA petición respondió (backend apagado). */
  protected readonly sinBackend = signal(false);

  /** Peticiones que faltan por responder. */
  private restantes = 3;
  private fallos = 0;

  ngOnInit(): void {
    this.api.listarEmpleados('', true).subscribe({
      next: (lista) => this.ok(() => this.empleados.set(lista)),
      error: () => this.fallo(),
    });
    this.api.listarAfiliaciones(true).subscribe({
      next: (lista) => this.ok(() => this.afiliaciones.set(lista)),
      error: () => this.fallo(),
    });
    this.api.listarPrestamos(true).subscribe({
      next: (lista) => {
        this.ok(() => this.prestamos.set(lista));
        // Firmas REALES de las solicitudes pendientes (RN-08), en silencio.
        for (const p of lista.filter((x) => x.estado === 'solicitado' && x.idPrestamo)) {
          this.api.estadoFirmas(p.idPrestamo!, true).subscribe({
            next: (estado) => {
              const actual = new Map(this.avanceFirmas());
              actual.set(
                p.idPrestamo!,
                (estado.firmoEmpleado ? 1 : 0) + (estado.firmoGerente ? 1 : 0),
              );
              this.avanceFirmas.set(actual);
            },
            error: () => {},
          });
        }
      },
      error: () => this.fallo(),
    });
  }

  private ok(asignar: () => void): void {
    asignar();
    this.conexion.marcarEnLinea();
    this.terminar();
  }

  private fallo(): void {
    this.fallos += 1;
    this.conexion.marcarSinConexion();
    this.terminar();
  }

  private terminar(): void {
    this.restantes -= 1;
    if (this.restantes <= 0) {
      this.cargando.set(false);
      this.sinBackend.set(this.fallos === 3);
    }
  }

  /* ------------------------- indicadores ------------------------ */

  /** Afiliados activos al fondo (RF-05). */
  protected readonly afiliados = computed(
    () => this.afiliaciones().filter((a) => a.activo).length,
  );

  /** Saldo total de ahorro acumulado por los afiliados. */
  protected readonly saldoFondo = computed(() =>
    this.afiliaciones().reduce((suma, a) => suma + Number(a.saldoAhorro ?? 0), 0),
  );

  /** Lo que el fondo recauda cada mes en aportes. */
  protected readonly aporteMensual = computed(() =>
    this.afiliaciones().reduce((suma, a) => suma + Number(a.aporteMensual ?? 0), 0),
  );

  /** Préstamos que todavía se están pagando (no pagados). */
  protected readonly vigentes = computed(() =>
    this.prestamos().filter((p) => p.estado !== 'pagado'),
  );

  /** Valor total de la cartera vigente. */
  protected readonly cartera = computed(() =>
    this.vigentes().reduce((suma, p) => suma + Number(p.monto ?? 0), 0),
  );

  /** Préstamos esperando las dos firmas (RN-08). */
  protected readonly pendientesFirma = computed(() =>
    this.prestamos().filter((p) => p.estado === 'solicitado'),
  );

  /** Empleados activos registrados. */
  protected readonly activos = computed(() => this.empleados().filter((e) => e.activo).length);

  /** Cartera agrupada por tipo de préstamo (para el gráfico de barras). */
  protected readonly carteraPorTipo = computed(() => {
    const porTipo = new Map<string, number>();
    for (const p of this.prestamos()) {
      const nombre = p.tipo?.nombre ?? 'Sin tipo';
      porTipo.set(nombre, (porTipo.get(nombre) ?? 0) + Number(p.monto ?? 0));
    }
    const filas = [...porTipo.entries()]
      .map(([nombre, monto]) => ({ nombre, monto }))
      .sort((a, b) => b.monto - a.monto);
    const total = filas.reduce((suma, f) => suma + f.monto, 0);
    return filas.map((f) => ({
      ...f,
      porcentaje: total > 0 ? Math.max(3, Math.round((f.monto / total) * 100)) : 0,
    }));
  });

  /** Saludo según la hora del día. */
  protected readonly saludo = computed(() => {
    const hora = new Date().getHours();
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
  });

  /* -------------------------- acciones ------------------------- */

  /** Iniciales del empleado para el avatar. */
  iniciales(empleado?: Empleado): string {
    if (!empleado) return '??';
    return (
      (empleado.nombres?.charAt(0) ?? '') + (empleado.apellidos?.charAt(0) ?? '')
    ).toUpperCase();
  }

  /** Avance de firmas de un préstamo (0, 1 o 2) según el backend. */
  firmasDe(prestamo: Prestamo): number {
    if (!prestamo.idPrestamo) return 0;
    return this.avanceFirmas().get(prestamo.idPrestamo) ?? 0;
  }

  /** Abre el detalle del préstamo. */
  verPrestamo(prestamo: Prestamo): void {
    this.router.navigate(['/prestamos', prestamo.idPrestamo]);
  }
}
