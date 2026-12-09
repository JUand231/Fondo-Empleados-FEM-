import { Component, OnDestroy, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { UiService } from './core/ui.service';

interface NavItem {
  ruta: string;
  etiqueta: string;
  icono: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnDestroy {
  protected readonly ui = inject(UiService);
  protected readonly titulo = signal('Panel general');
  protected readonly sidebarAbierto = signal(false);
  protected readonly enDemo = signal(true);
  protected readonly otpDemo = '246810';

  private router = inject(Router);
  private sub: Subscription;

  /** Íconos SVG (stroke) del menú lateral. */
  readonly nav: NavItem[] = [
    { ruta: '/', etiqueta: 'Dashboard', icono: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
    { ruta: '/empleados', etiqueta: 'Empleados', icono: 'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
    { ruta: '/fondo', etiqueta: 'Fondo y aportes', icono: 'M3 7h18v12H3zM3 7l1-3h14M16.5 13.5h2.5' },
    { ruta: '/prestamos', etiqueta: 'Préstamos', icono: 'M12 2v20M16.5 6.5H10a3.5 3.5 0 0 0 0 7h4.5a3.5 3.5 0 0 1 0 7H7' },
    { ruta: '/nomina', etiqueta: 'Nómina', icono: 'M4 20V11M10 20V4M16 20v-6M22 20H2' },
    { ruta: '/firmar', etiqueta: 'Firmar documento', icono: 'M12 20h9M16.4 3.6a2.1 2.1 0 0 1 3 3L7.5 18.5 3 20l1.5-4.5z' },
  ];

  constructor() {
    this.sub = this.router.events
      .pipe(filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd))
      .subscribe(() => {
        this.leerTitulo();
        this.sidebarAbierto.set(false);
        window.scrollTo({ top: 0 });
      });
    this.leerTitulo();
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  toggleSidebar(): void {
    this.sidebarAbierto.update((v) => !v);
  }

  private leerTitulo(): void {
    let ruta = this.router.routerState.snapshot.root;
    while (ruta.firstChild) ruta = ruta.firstChild;
    this.titulo.set((ruta.data['titulo'] as string) ?? 'Panel general');
  }
}
