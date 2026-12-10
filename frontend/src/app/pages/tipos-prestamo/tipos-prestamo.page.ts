import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { TipoPrestamo } from '../../models/tipo-prestamo';

/** Tipo en blanco para el formulario. */
function tipoVacio(): TipoPrestamo {
  return { nombre: '', montoMax: 0, plazoMax: 0, tasa: 0 };
}

/** Errores de validación del formulario (coinciden con el backend). */
interface ErroresTipo {
  nombre: string | null;
  montoMax: string | null;
  plazoMax: string | null;
  tasa: string | null;
}

/**
 * Pantalla RF-08 — Parametrización de los tipos de préstamo
 * (Vehículo, Libre, Educativo y Libranza).
 *
 *  - GET   /api/tipos-prestamo      → catálogo
 *  - POST  /api/tipos-prestamo      → crear
 *  - PUT   /api/tipos-prestamo/{id} → editar
 *
 * RN-04: monto y plazo pedidos en "Nueva solicitud" nunca pueden superar
 * estos parámetros; el backend los valida y responde 400 (SweetAlert2).
 */
@Component({
  selector: 'app-tipos-prestamo',
  imports: [CurrencyPipe, RouterLink],
  styleUrl: './tipos-prestamo.page.css',
  templateUrl: './tipos-prestamo.page.html',
})
export class TiposPrestamoPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly tipos = signal<TipoPrestamo[]>([]);
  protected readonly borrador = signal<TipoPrestamo>(tipoVacio());
  protected readonly editandoId = signal<number | null>(null);
  protected readonly intentado = signal(false);
  protected readonly cargando = signal(true);

  /** Cantidad de tipos parametrizados. */
  protected readonly totalTipos = computed(() => this.tipos().length);

  /** Tasa mensual promedio de los tipos. */
  protected readonly tasaPromedio = computed(() => {
    const lista = this.tipos();
    if (lista.length === 0) return 0;
    return Number((lista.reduce((suma, t) => suma + Number(t.tasa), 0) / lista.length).toFixed(2));
  });

  /** Monto máximo más alto de todo el catálogo. */
  protected readonly montoMaximo = computed(() =>
    this.tipos().reduce((max, t) => Math.max(max, Number(t.montoMax)), 0),
  );

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    this.api.listarTiposPrestamo().subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  setNombre(valor: string): void {
    this.borrador.update((t) => ({ ...t, nombre: valor }));
  }

  setMontoMax(valor: string): void {
    this.borrador.update((t) => ({ ...t, montoMax: Number(valor) }));
  }

  setPlazoMax(valor: string): void {
    this.borrador.update((t) => ({ ...t, plazoMax: Number(valor) }));
  }

  setTasa(valor: string): void {
    this.borrador.update((t) => ({ ...t, tasa: Number(valor) }));
  }

  /** Errores campo por campo (null = válido). */
  protected get errores(): ErroresTipo {
    const t = this.borrador();
    return {
      nombre: !t.nombre.trim() ? 'El nombre del tipo es obligatorio.' : null,
      montoMax: !t.montoMax || t.montoMax <= 0 ? 'El monto máximo debe ser mayor que 0.' : null,
      plazoMax: !t.plazoMax || t.plazoMax <= 0 ? 'El plazo máximo debe ser mayor que 0.' : null,
      tasa: t.tasa == null || t.tasa < 0 ? 'La tasa no puede ser negativa.' : null,
    };
  }

  errorDe(campo: keyof ErroresTipo): string | null {
    return this.intentado() ? this.errores[campo] : null;
  }

  editar(tipo: TipoPrestamo): void {
    this.editandoId.set(tipo.idTipo ?? null);
    this.borrador.set({ ...tipo });
    this.intentado.set(false);
  }

  nuevo(): void {
    this.editandoId.set(null);
    this.borrador.set(tipoVacio());
    this.intentado.set(false);
  }

  /** Crea (POST) o actualiza (PUT) el tipo y recarga la tabla. */
  guardar(): void {
    this.intentado.set(true);
    const e = this.errores;
    if (e.nombre || e.montoMax || e.plazoMax || e.tasa) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'Nombre, monto máximo, plazo máximo y tasa son obligatorios.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    this.api.guardarTipoPrestamo(this.borrador()).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.editandoId() ? 'Tipo actualizado' : 'Tipo creado',
          text: 'Los parámetros quedaron guardados.',
        });
        this.listar();
        this.nuevo();
      },
      // Los 400 de negocio (nombre duplicado, validaciones) los pinta el interceptor
      error: () => {},
    });
  }
}
