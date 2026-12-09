import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe, NgClass } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { FirmaService } from '../../services/firma.service';
import { Prestamo } from '../../models/prestamo';

/** Filtros del toolbar (segmentado de estados). */
type Filtro = 'todos' | 'solicitado' | 'aprobado' | 'en_pago' | 'pagado';

/**
 * Cartera de préstamos (RF-09, RF-23):
 * lista de todas las solicitudes con su estado, la cuota mensual y el
 * avance de las dos firmas (RN-08). El filtro por estado se aplica en la
 * pantalla sobre la lista completa.
 */
@Component({
  selector: 'app-prestamos',
  imports: [RouterLink, CurrencyPipe, NgClass],
  styleUrl: './prestamos.page.css',
  templateUrl: './prestamos.page.html',
})
export class PrestamosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly conexion = inject(ConexionService);
  protected readonly firmas = inject(FirmaService);

  protected readonly prestamos = signal<Prestamo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);

  /** Texto del buscador (filtro local: empleado o documento). */
  protected readonly busqueda = signal('');
  /** Estado seleccionado en el segmentado. */
  protected readonly filtro = signal<Filtro>('todos');
  protected readonly opciones: Filtro[] = ['todos', 'solicitado', 'aprobado', 'en_pago', 'pagado'];

  ngOnInit(): void {
    this.api.listarPrestamos(true).subscribe({
      next: (lista) => {
        this.prestamos.set(lista);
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

  /** Préstamos que coinciden con la búsqueda y el estado. */
  protected readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const estado = this.filtro();
    return this.prestamos().filter((p) => {
      const coincideEstado = estado === 'todos' || p.estado === estado;
      const nombre = `${p.empleado?.nombres ?? ''} ${p.empleado?.apellidos ?? ''}`.toLowerCase();
      const documento = String(p.empleado?.documento ?? '');
      const coincideTexto = !texto || nombre.includes(texto) || documento.includes(texto);
      return coincideEstado && coincideTexto;
    });
  });

  protected readonly porEstado = computed(() => {
    const conteo: { [clave: string]: number } = {
      solicitado: 0,
      aprobado: 0,
      en_pago: 0,
      pagado: 0,
    };
    for (const p of this.prestamos()) {
      const clave = String(p.estado);
      if (clave in conteo) conteo[clave] += 1;
    }
    return conteo;
  });

  /** Valor total de la cartera (todos los estados). */
  protected readonly carteraTotal = computed(() =>
    this.prestamos().reduce((suma, p) => suma + Number(p.monto ?? 0), 0),
  );

  /** Mensualidad total comprometida con el fondo. */
  protected readonly cuotasTotal = computed(() =>
    this.prestamos()
      .filter((p) => p.estado !== 'pagado')
      .reduce((suma, p) => suma + Number(p.cuotaMensual ?? 0), 0),
  );

  /** Documentos que esperan las dos firmas. */
  protected readonly pendientes = computed(
    () => this.prestamos().filter((p) => p.estado === 'solicitado').length,
  );

  /** Limpia búsqueda y filtro. */
  limpiar(): void {
    this.busqueda.set('');
    this.filtro.set('todos');
  }

  /** Avance de firmas del préstamo (0/1/2). */
  firmasDe(prestamo: Prestamo): number {
    return this.firmas.contador('prestamo', prestamo.idPrestamo ?? 0);
  }

  /** Abre el detalle del préstamo. */
  ver(prestamo: Prestamo): void {
    if (prestamo.idPrestamo) this.router.navigate(['/prestamos', prestamo.idPrestamo]);
  }

  /** Iniciales del empleado para el avatar. */
  iniciales(prestamo: Prestamo): string {
    const e = prestamo.empleado;
    if (!e) return '??';
    return ((e.nombres?.charAt(0) ?? '') + (e.apellidos?.charAt(0) ?? '')).toUpperCase();
  }
}
