import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../../services/api.service';
import { Cargo } from '../../../models/cargo';
import { Empleado } from '../../../models/empleado';

/** Errores de validación campo por campo (null = válido). */
interface ErroresFormulario {
  documento: string | null;
  nombres: string | null;
  apellidos: string | null;
  celular: string | null;
  correo: string | null;
  fechaNacimiento: string | null;
  cargo: string | null;
  salario: string | null;
}

/** Empleado en blanco para el modo creación. */
function empleadoVacio(): Empleado {
  return {
    documento: '',
    nombres: '',
    apellidos: '',
    celular: '',
    correo: '',
    direccion: '',
    fechaNacimiento: '',
    cargo: { nombre: '', salario: 0 },
    salario: 0,
    activo: true,
  };
}

/**
 * Pantalla 3 — Formulario de empleado (crear y editar en la misma pantalla).
 *  - /empleados/nuevo          → modo creación (RF-01)
 *  - /empleados/:id/editar     → modo edición   (RF-03)
 *  - El desplegable de cargos viene de GET /api/cargos (RF-02)
 *  - Validaciones en el formulario; el HTTP 400 del backend (p. ej.
 *    documento duplicado) lo muestra el interceptor con SweetAlert2.
 */
@Component({
  selector: 'app-empleado-form',
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './empleado-form.page.css',
  templateUrl: './empleado-form.page.html',
})
export class EmpleadoFormPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  /** Opciones del desplegable de cargos. */
  protected readonly cargos = signal<Cargo[]>([]);
  /** Copia editable del empleado (borrador del formulario). */
  protected readonly borrador = signal<Empleado>(empleadoVacio());
  /** id en edición (null = creando). */
  protected readonly editandoId = signal<number | null>(null);
  /** true cuando el usuario intentó guardar (para mostrar errores). */
  protected readonly intentado = signal(false);

  ngOnInit(): void {
    // Cargos para el desplegable
    this.api.listarCargos().subscribe((cargos) => this.cargos.set(cargos));

    // La misma pantalla atiende crear (sin id) y editar (con id)
    this.ruta.params.subscribe((params) => {
      const id = params['id'] ? Number(params['id']) : null;
      this.editandoId.set(id);
      this.intentado.set(false);
      if (id) {
        this.api.obtenerEmpleado(id).subscribe((empleado) => this.borrador.set({ ...empleado }));
      } else {
        this.borrador.set(empleadoVacio());
      }
    });
  }

  /** Actualiza un campo de texto del borrador. */
  setCampo(
    campo: 'documento' | 'nombres' | 'apellidos' | 'celular' | 'correo' | 'direccion' | 'fechaNacimiento',
    valor: string,
  ): void {
    this.borrador.update((b) => ({ ...b, [campo]: valor }));
  }

  setSalario(valor: string): void {
    this.borrador.update((b) => ({ ...b, salario: Number(valor) }));
  }

  /** Cambia el cargo del desplegable (RF-02). */
  setCargo(idValor: string): void {
    const cargo = this.cargos().find((c) => String(c.idCargo) === idValor);
    if (!cargo) return;
    this.borrador.update((b) => ({
      ...b,
      cargo,
      // Si el salario está vacío, tomo el del cargo elegido
      salario: b.salario ? b.salario : cargo.salario,
    }));
  }

  /** Errores de validación campo por campo (null = válido). */
  protected get errores(): ErroresFormulario {
    const b = this.borrador();
    return {
      documento: !b.documento.trim()
        ? 'El documento es obligatorio.'
        : !/^\d{5,15}$/.test(b.documento.trim())
          ? 'Solo números, entre 5 y 15 dígitos.'
          : null,
      nombres: !b.nombres.trim() ? 'Los nombres son obligatorios.' : null,
      apellidos: !b.apellidos.trim() ? 'Los apellidos son obligatorios.' : null,
      celular: !b.celular.trim()
        ? 'El celular es obligatorio.'
        : !/^\d{10}$/.test(b.celular.trim())
          ? 'Debe tener exactamente 10 dígitos.'
          : null,
      correo:
        b.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.correo) ? 'Correo inválido.' : null,
      fechaNacimiento: !b.fechaNacimiento ? 'La fecha de nacimiento es obligatoria.' : null,
      cargo: !b.cargo?.idCargo ? 'Selecciona un cargo.' : null,
      salario: !b.salario || b.salario <= 0 ? 'El salario es obligatorio.' : null,
    };
  }

  /** true si algún campo obligatorio sigue mal. */
  protected get formularioInvalido(): boolean {
    return Object.values(this.errores).some((error) => error !== null);
  }

  /** Muestra el error de un campo solo después del primer intento. */
  errorDe(campo: keyof ErroresFormulario): string | null {
    return this.intentado() ? this.errores[campo] : null;
  }

  /** Guarda (RF-01 al crear, RF-03 al editar) y vuelve al listado. */
  guardar(): void {
    this.intentado.set(true);
    if (this.formularioInvalido) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'Hay campos obligatorios o con formato inválido.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    this.api.guardarEmpleado(this.borrador()).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.editandoId() ? 'Empleado actualizado' : 'Empleado registrado',
          text: 'Los datos se guardaron correctamente.',
          confirmButtonText: 'Volver al listado',
        }).then(() => this.router.navigate(['/empleados']));
      },
      // El error de negocio (400, p. ej. documento duplicado) lo pinta el interceptor
      error: () => {},
    });
  }
}
