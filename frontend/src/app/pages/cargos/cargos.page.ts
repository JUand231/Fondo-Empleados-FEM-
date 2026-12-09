import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { Cargo } from '../../models/cargo';

/** Cargo en blanco para el formulario. */
function cargoVacio(): Cargo {
  return { nombre: '', salario: 0 };
}

/** Errores de validación del formulario de cargos. */
interface ErroresCargo {
  nombre: string | null;
  salario: string | null;
}

/**
 * Pantalla 4 — Listado de cargos con CRUD básico (RF-02).
 *  - GET    /api/cargos      → tabla (nombre y salario)
 *  - POST   /api/cargos      → crear
 *  - PUT    /api/cargos/{id} → editar
 *  (el backend no expone DELETE para cargos)
 */
@Component({
  selector: 'app-cargos',
  imports: [CurrencyPipe, RouterLink],
  styleUrl: './cargos.page.css',
  templateUrl: './cargos.page.html',
})
export class CargosPage implements OnInit {
  private readonly api = inject(ApiService);

  /** Cargos de la tabla. */
  protected readonly cargos = signal<Cargo[]>([]);
  /** Copia editable del cargo del formulario. */
  protected readonly borrador = signal<Cargo>(cargoVacio());
  /** id en edición (null = creando). */
  protected readonly editandoId = signal<number | null>(null);
  /** true cuando el usuario intentó guardar (para mostrar errores). */
  protected readonly intentado = signal(false);

  /** Salario base promedio de todos los cargos (chip de resumen). */
  protected readonly salarioPromedio = computed(() => {
    const lista = this.cargos();
    if (lista.length === 0) return 0;
    return Math.round(lista.reduce((suma, c) => suma + c.salario, 0) / lista.length);
  });

  ngOnInit(): void {
    this.listar();
  }

  /** Carga la lista de cargos. */
  listar(): void {
    this.api.listarCargos().subscribe((cargos) => this.cargos.set(cargos));
  }

  setNombre(valor: string): void {
    this.borrador.update((c) => ({ ...c, nombre: valor }));
  }

  setSalario(valor: string): void {
    this.borrador.update((c) => ({ ...c, salario: Number(valor) }));
  }

  /** Errores campo por campo (null = válido). */
  protected get errores(): ErroresCargo {
    const c = this.borrador();
    return {
      nombre: !c.nombre.trim() ? 'El nombre del cargo es obligatorio.' : null,
      salario: !c.salario || c.salario <= 0 ? 'El salario debe ser mayor que 0.' : null,
    };
  }

  /** Muestra el error de un campo solo después del primer intento. */
  errorDe(campo: keyof ErroresCargo): string | null {
    return this.intentado() ? this.errores[campo] : null;
  }

  /** Carga un cargo existente en el formulario para editarlo. */
  editar(cargo: Cargo): void {
    this.editandoId.set(cargo.idCargo ?? null);
    this.borrador.set({ ...cargo });
    this.intentado.set(false);
  }

  /** Deja el formulario listo para crear un cargo nuevo. */
  nuevo(): void {
    this.editandoId.set(null);
    this.borrador.set(cargoVacio());
    this.intentado.set(false);
  }

  /** Crea (POST) o actualiza (PUT) el cargo y recarga la tabla. */
  guardar(): void {
    this.intentado.set(true);
    if (this.errores.nombre || this.errores.salario) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'El nombre y el salario del cargo son obligatorios.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    this.api.guardarCargo(this.borrador()).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.editandoId() ? 'Cargo actualizado' : 'Cargo creado',
          text: 'Los datos se guardaron correctamente.',
        });
        this.listar();
        this.nuevo();
      },
      // El error de negocio (400, p. ej. nombre duplicado) lo pinta el interceptor
      error: () => {},
    });
  }
}
