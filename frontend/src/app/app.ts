import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ConexionService } from './services/conexion.service';

/**
 * Layout de la aplicación: barra lateral con el menú agrupado, barra superior
 * con la sección + título de la pantalla y el estado de la API, y el
 * contenedor donde se pintan las rutas.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  protected readonly conexion = inject(ConexionService);

  /** true = menú lateral abierto (solo en pantallas pequeñas). */
  protected readonly sidebarAbierto = signal(false);

  /** Fecha de hoy en la barra superior ('12 dic 2026'). */
  protected readonly fechaHoy = new Date().toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  /** Ruta actual (para el título y la miga de pan). */
  private readonly eventos = toSignal(this.router.events, { initialValue: null });
  private readonly url = computed(() => {
    const evento = this.eventos();
    return evento instanceof NavigationEnd
      ? evento.urlAfterRedirects
      : this.router.routerState.snapshot.url;
  });

  /** Título que se muestra en la barra superior según la ruta actual. */
  protected readonly titulo = computed(() => {
    const u = this.url();
    if (u.startsWith('/prestamos/nuevo')) return 'Nueva solicitud de préstamo';
    if (/\/prestamos\/\d+/.test(u)) return 'Detalle del préstamo';
    if (u.startsWith('/prestamos')) return 'Cartera de préstamos';
    if (u.startsWith('/empleados/nuevo')) return 'Nuevo empleado';
    if (/\/empleados\/\d+\/editar/.test(u)) return 'Editar empleado';
    if (/\/empleados\/\d+\/estado-cuenta/.test(u)) return 'Estado de cuenta';
    if (u.startsWith('/empleados')) return 'Empleados';
    if (u.startsWith('/cargos')) return 'Cargos';
    if (u.startsWith('/tipos-prestamo')) return 'Tipos de préstamo';
    if (u.startsWith('/fondo')) return 'Fondo y aportes';
    if (u.startsWith('/firmar')) return 'Firma digital';
    if (u.startsWith('/nomina')) return 'Nómina';
    return 'Dashboard';
  });

  /** Miga de pan: la sección a la que pertenece la pantalla. */
  protected readonly seccion = computed(() => {
    const u = this.url();
    if (u.startsWith('/prestamos') || u.startsWith('/tipos-prestamo')) return 'Préstamos';
    if (u.startsWith('/empleados') || u.startsWith('/cargos')) return 'Personas';
    if (u.startsWith('/fondo')) return 'Fondo';
    if (u.startsWith('/firmar') || u.startsWith('/nomina')) return 'Firma y nómina';
    return 'General';
  });

  /** Abre/cierra el menú lateral en móvil. */
  toggleSidebar(): void {
    this.sidebarAbierto.update((abierto) => !abierto);
  }

  /** Cierra el menú al navegar (clic sobre un enlace). */
  cerrarSidebar(): void {
    this.sidebarAbierto.set(false);
  }
}
