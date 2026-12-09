import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

/**
 * Layout de la aplicación: barra lateral con el menú, barra superior con
 * el título de la pantalla y el estado de la API, y el contenedor donde
 * se pintan las rutas.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);

  /** true = menú lateral abierto (solo en pantallas pequeñas). */
  protected readonly sidebarAbierto = signal(false);

  /** Título que se muestra en la barra superior según la ruta actual. */
  private readonly eventos = toSignal(this.router.events, { initialValue: null });
  protected readonly titulo = computed(() => {
    const evento = this.eventos();
    const url =
      evento instanceof NavigationEnd ? evento.urlAfterRedirects : this.router.routerState.snapshot.url;
    if (url.includes('/cargos')) return 'Cargos';
    if (url.includes('/nuevo') || url.includes('/editar')) return 'Formulario de empleado';
    return 'Empleados';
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
