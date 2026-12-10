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
  /** Copia tal cual vino del backend (para detectar los cambios RF-13). */
  protected readonly original = signal<Empleado | null>(null);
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
        this.api.obtenerEmpleado(id).subscribe((empleado) => {
          this.borrador.set({ ...empleado });
          this.original.set({ ...empleado });
        });
      } else {
        this.borrador.set(empleadoVacio());
        this.original.set(null);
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

  /**
   * Guarda el formulario:
   *  - creación             → POST  /api/empleados            (RF-01)
   *  - edición normal       → PUT   /api/empleados/{id}       (RF-03)
   *  - edición con cambios  → PUT solo lo demás + POST /api/actualizaciones
   *    de celular, correo o dirección, que quedan PENDIENTES de firma       (RF-13)
   *
   * RN-07: los 3 campos sensibles no se aplican hasta que el empleado
   * firma con el OTP válido; el backend los copia recién al aplicar.
   */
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

    const borrador = this.borrador();
    const id = this.editandoId();
    const original = this.original();

    // Campos que el backend solo acepta mediante firma (RF-13)
    const sensibles = ['celular', 'correo', 'direccion'] as const;
    const datosNuevos: Record<string, string> = {};
    if (id && original) {
      for (const campo of sensibles) {
        const antes = String(original[campo] ?? '').trim();
        const despues = String(borrador[campo] ?? '').trim();
        if (despues !== antes) datosNuevos[campo] = despues;
      }
    }

    if (Object.keys(datosNuevos).length > 0) {
      // 1) Guarda los cambios que NO necesitan firma (nombres, cargo, salario…)
      const paraPut: Empleado = { ...borrador };
      for (const campo of sensibles) {
        if (campo in datosNuevos) paraPut[campo] = original![campo] ?? '';
      }
      this.api.guardarEmpleado(paraPut).subscribe({
        next: () => this.solicitarFirmaCambio(id!, datosNuevos),
        // 400 de negocio (p. ej. documento duplicado) → interceptor
        error: () => {},
      });
      return;
    }

    // Creación o edición sin campos sensibles: todo directo (RF-01 / RF-03)
    this.api.guardarEmpleado(borrador).subscribe({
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

  /**
   * RF-13 / RF-14: propone los cambios sensibles y pide la firma.
   * El backend guarda la solicitud como 'pendiente', envía el OTP por
   * WhatsApp y (en modo simulado) devuelve el código para mostrarlo.
   */
  private solicitarFirmaCambio(idEmpleado: number, datosNuevos: object): void {
    this.api.solicitarActualizacion(idEmpleado, datosNuevos).subscribe({
      next: (respuesta) => {
        Swal.fire({
          icon: 'info',
          title: 'Cambio pendiente de firma',
          text:
            'Se envió un código de 6 dígitos al celular del empleado. ' +
            'Los cambios se aplican recién cuando él firme con el código válido.',
          confirmButtonText: 'Ir a firmar',
        }).then(() => {
          this.router.navigate(['/firmar'], {
            queryParams: {
              doc: 'actualizacion',
              ref: respuesta.solicitud.idActualizacion,
              codigo: respuesta.codigoSimulado ?? '',
              volver: `/empleados/${idEmpleado}/editar`,
            },
          });
        });
      },
      // El 400 (campo no permitido, empleado inexistente) lo pinta el interceptor
      error: () => {},
    });
  }
}
