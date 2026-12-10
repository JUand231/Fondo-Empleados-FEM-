import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { Empleado } from '../../models/empleado';

/**
 * Pantalla 1 + 2 — Listado de empleados con buscador en vivo.
 *  - RF-01/RF-03: la tabla se carga desde GET /api/empleados
 *  - RF-03: el buscador consulta GET /api/empleados?buscar= (documento o apellido)
 *  - RF-04: botón "Inactivar" con confirmación → DELETE (borrado lógico)
 */
@Component({
  selector: 'app-empleados',
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './empleados.page.css',
  templateUrl: './empleados.page.html',
})
export class EmpleadosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  /** Empleados que se muestran en la tabla. */
  protected readonly empleados = signal<Empleado[]>([]);
  /** Texto del buscador (va al backend como ?buscar=). */
  protected readonly busqueda = signal('');
  /** true mientras el backend responde. */
  protected readonly cargando = signal(true);
  /** Filtro de estado del toolbar (Todos / Activos / Inactivos). */
  protected readonly filtro = signal<'todos' | 'activos' | 'inactivos'>('todos');
  /** Opciones del control segmentado del toolbar. */
  protected readonly opcionesFiltro = ['todos', 'activos', 'inactivos'] as const;

  /** Empleados que se muestran en la tabla (búsqueda + filtro de estado). */
  protected readonly visibles = computed(() => {
    const lista = this.empleados();
    const estado = this.filtro();
    if (estado === 'todos') return lista;
    return lista.filter((e) => (estado === 'activos' ? e.activo : !e.activo));
  });

  /** Empleados activos en la lista actual (chip de resumen). */
  protected readonly activos = computed(() => this.empleados().filter((e) => e.activo).length);
  /** Empleados inactivos en la lista actual (chip de resumen). */
  protected readonly inactivos = computed(() => this.empleados().filter((e) => !e.activo).length);

  /** Temporizador del debounce: evita una petición por tecla. */
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.listar();
  }

  /** Carga la lista (aplicando el texto del buscador si hay). */
  listar(): void {
    this.cargando.set(true);
    this.api.listarEmpleados(this.busqueda()).subscribe({
      next: (lista) => {
        this.empleados.set(lista);
        this.cargando.set(false);
      },
      // El error (p. ej. backend caído) lo muestra el interceptor con SweetAlert2
      error: () => this.cargando.set(false),
    });
  }

  /**
   * Buscador en vivo (RF-03): espera 300 ms a que el usuario termine de
   * escribir y luego consulta /api/empleados?buscar=...
   */
  alEscribir(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.busqueda.set(texto);
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.listar(), 300);
  }

  /** Borra el filtro y el estado, y recarga la lista completa. */
  limpiar(): void {
    this.busqueda.set('');
    this.filtro.set('todos');
    this.listar();
  }

  /** Iniciales del empleado para el avatar de la tabla. */
  iniciales(empleado: Empleado): string {
    return (empleado.nombres.charAt(0) + empleado.apellidos.charAt(0)).toUpperCase();
  }

  /** Pasa a la pantalla de formulario en modo edición. */
  editar(empleado: Empleado): void {
    this.router.navigate(['/empleados', empleado.idEmpleado, 'editar']);
  }

  /** RF-04 — inactivar con confirmación (borrado lógico, no borra histórico). */
  inactivar(empleado: Empleado): void {
    Swal.fire({
      icon: 'question',
      title: '¿Inactivar empleado?',
      text: `${empleado.nombres} ${empleado.apellidos} quedará como inactivo (borrado lógico).`,
      showCancelButton: true,
      confirmButtonText: 'Sí, inactivar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed || !empleado.idEmpleado) return;
      this.api.inactivarEmpleado(empleado.idEmpleado).subscribe({
        next: () => {
          Swal.fire('Inactivado', 'El empleado quedó inactivado.', 'success');
          this.listar();
        },
        error: () => {}, // el mensaje lo pinta el interceptor
      });
    });
  }
}
