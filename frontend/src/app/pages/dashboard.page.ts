import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { DashboardData } from '../core/models';
import { etiquetaEstado, iniciales } from '../core/estados';
import { money } from '../core/finanzas';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  styleUrl: './dashboard.page.scss',
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  private api = inject(FemService);

  protected data = signal<DashboardData | null>(null);
  protected cargando = signal(true);
  protected readonly money = money;
  protected readonly iniciales = iniciales;
  protected readonly etiquetaEstado = etiquetaEstado;

  ngOnInit(): void {
    this.api.dashboard().subscribe((d) => {
      this.data.set(d);
      this.cargando.set(false);
    });
  }

  protected get maxMes(): number {
    const d = this.data();
    return d ? Math.max(...d.cuotasPorMes.map((m) => m.valor)) : 1;
  }
}
