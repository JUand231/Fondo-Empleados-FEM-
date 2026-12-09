import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Empleado } from '../core/models';
import { CARGOS } from '../core/demo.data';
import { iniciales } from '../core/estados';
import { money } from '../core/finanzas';

@Component({
  selector: 'app-empleados',
  imports: [FormsModule, RouterLink],
  styleUrl: './empleados.page.scss',
  templateUrl: './empleados.page.html',
})
export class EmpleadosPage implements OnInit {
  private api = inject(FemService);
  private ui = inject(UiService);

  protected todos = signal<Empleado[]>([]);
  protected cargando = signal(true);
  protected busqueda = signal('');
  protected filtro = signal<string>('todos');

  protected modal = signal(false);
  protected editando = signal<number | null>(null);
  protected borrador = signal<Partial<Empleado>>({});

  protected readonly money = money;
  protected readonly iniciales = iniciales;

  ngOnInit(): void {
    this.api.empleados().subscribe((list) => {
      this.todos.set(list);
      this.cargando.set(false);
    });
  }

  protected get visibles(): Empleado[] {
    const q = this.busqueda().trim().toLowerCase();
    return this.todos().filter((e) => {
      const coincide =
        !q ||
        e.documento.includes(q) ||
        e.nombres.toLowerCase().includes(q) ||
        e.apellidos.toLowerCase().includes(q);
      const estadoOk =
        this.filtro() === 'todos' ||
        (this.filtro() === 'activos' && e.activo) ||
        (this.filtro() === 'inactivos' && !e.activo);
      return coincide && estadoOk;
    });
  }

  nuevo(): void {
    this.editando.set(null);
    this.borrador.set({
      documento: '', nombres: '', apellidos: '', celular: '', correo: '',
      direccion: '', fechaNacimiento: '1995-01-01', salario: 1900000,
      cargo: { idCargo: 3, nombre: 'Auxiliar Administrativo', salario: 1900000 },
      activo: true,
    });
    this.modal.set(true);
  }

  editar(e: Empleado): void {
    this.editando.set(e.idEmpleado);
    this.borrador.set({ ...e });
    this.modal.set(true);
  }

  cerrar(): void {
    this.modal.set(false);
  }

  guardar(): void {
    const b = this.borrador();

    if (!b.documento || !b.nombres || !b.apellidos || !b.celular) {
      this.ui.error('Completa los campos obligatorios: documento, nombres, apellidos y celular.');
      return;
    }

    const dupDoc = this.todos().some(
      (e) => e.documento === b.documento && e.idEmpleado !== this.editando()
    );
    const dupCel = this.todos().some(
      (e) => e.celular === b.celular && e.idEmpleado !== this.editando()
    );
    if (dupDoc) { this.ui.error('Ya existe un empleado con ese documento (RN-01).'); return; }
    if (dupCel) { this.ui.error('Ya existe un empleado con ese celular (RN-01).'); return; }

    const esEdicion = this.editando() !== null;

    this.api.guardarEmpleado(b as Empleado).subscribe((guardado) => {
      if (esEdicion) {
        this.todos.update((list) =>
          list.map((e) => (e.idEmpleado === guardado.idEmpleado ? { ...e, ...b } : e))
        );
        this.ui.success('Datos actualizados: queda PENDIENTE DE FIRMA del empleado por WhatsApp (RF-13).');
      } else {
        this.todos.update((list) => [...list, { ...(b as Empleado), idEmpleado: guardado.idEmpleado, activo: true }]);
        this.ui.success('Empleado registrado correctamente.');
      }
      this.cerrar();
    });
  }

  inactivar(e: Empleado): void {
    const confirmar = window.confirm(
      `¿Inactivar a ${e.nombres} ${e.apellidos}? Se aplica borrado lógico (RF-04), no se borra el histórico.`
    );
    if (!confirmar) return;
    this.todos.update((list) =>
      list.map((x) => (x.idEmpleado === e.idEmpleado ? { ...x, activo: false } : x))
    );
    this.ui.info('Empleado inactivado (borrado lógico).');
  }

  setCampo(campo: string, valor: unknown): void {
    if (campo === 'cargo') {
      const cargo = CARGOS.find((c) => c.idCargo === Number(valor));
      if (cargo) {
        this.borrador.update((b) => ({ ...b, cargo, salario: cargo.salario }));
        return;
      }
    }
    this.borrador.update((b) => ({ ...b, [campo]: valor }));
  }
}
