import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { ApiService } from '../../services/api.service';
import { ConexionService } from '../../services/conexion.service';
import { Afiliacion } from '../../models/afiliacion';
import { Aporte } from '../../models/aporte';
import { Empleado } from '../../models/empleado';

/**
 * Pantalla del fondo (RF-05, RF-06, RF-07):
 *  - lista de afiliados con su aporte mensual y saldo de ahorro;
 *  - registro de un aporte por período (el backend incrementa el saldo);
 *  - afiliación de un empleado que todavía no pertenece al fondo.
 *
 * Las lecturas van silenciosas: si el backend está caído la pantalla muestra
 * su aviso en vez de lanzar alertas.
 */
@Component({
  selector: 'app-fondo',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  styleUrl: './fondo.page.css',
  templateUrl: './fondo.page.html',
})
export class FondoPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly conexion = inject(ConexionService);

  /** Afiliaciones activas. */
  protected readonly afiliaciones = signal<Afiliacion[]>([]);
  /** Empleados registrados (para afiliar a los que falta). */
  protected readonly empleados = signal<Empleado[]>([]);
  /** Aportes del período en curso. */
  protected readonly aportes = signal<Aporte[]>([]);

  protected readonly cargando = signal(true);
  protected readonly sinBackend = signal(false);

  /** Texto del buscador (filtro local sobre la tabla). */
  protected readonly busqueda = signal('');
  /** Período del aporte: 'AAAA-MM' con el mes en curso. */
  protected readonly periodo = signal<string>(new Date().toISOString().slice(0, 7));

  /** Borrador del formulario de aporte. */
  protected readonly aporte = signal<{ idAfiliacion?: number; monto: number }>({ monto: 0 });
  /** true tras el primer intento de guardar (para mostrar errores). */
  protected readonly intentadoAporte = signal(false);

  /** Borrador del formulario de afiliación. */
  protected readonly afiliacion = signal<{ idEmpleado?: number; aporteMensual: number }>({
    aporteMensual: 0,
  });
  protected readonly intentadoAfiliar = signal(false);

  private restantes = 3;
  private fallos = 0;

  ngOnInit(): void {
    this.api.listarAfiliaciones(true).subscribe({
      next: (lista) => this.ok(() => this.afiliaciones.set(lista)),
      error: () => this.fallo(),
    });
    this.api.listarEmpleados('', true).subscribe({
      next: (lista) => this.ok(() => this.empleados.set(lista)),
      error: () => this.fallo(),
    });
    this.api.listarAportesPorPeriodo(this.periodo(), true).subscribe({
      next: (lista) => this.ok(() => this.aportes.set(lista)),
      error: () => this.fallo(),
    });
  }

  private ok(asignar: () => void): void {
    asignar();
    this.conexion.marcarEnLinea();
    this.terminar();
  }

  private fallo(): void {
    this.fallos += 1;
    this.conexion.marcarSinConexion();
    this.terminar();
  }

  private terminar(): void {
    this.restantes -= 1;
    if (this.restantes <= 0) {
      this.cargando.set(false);
      this.sinBackend.set(this.fallos === 3);
    }
  }

  /* ------------------------- indicadores ------------------------ */

  protected readonly afiliadosActivos = computed(
    () => this.afiliaciones().filter((a) => a.activo).length,
  );

  protected readonly saldoFondo = computed(() =>
    this.afiliaciones().reduce((suma, a) => suma + Number(a.saldoAhorro ?? 0), 0),
  );

  protected readonly recaudadoPeriodo = computed(() =>
    this.aportes().reduce((suma, a) => suma + Number(a.monto ?? 0), 0),
  );

  /** Afiliados que coinciden con el texto del buscador. */
  protected readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const lista = this.afiliaciones();
    if (!texto) return lista;
    return lista.filter((a) => {
      const nombre = `${a.empleado?.nombres ?? ''} ${a.empleado?.apellidos ?? ''}`.toLowerCase();
      const documento = String(a.empleado?.documento ?? '');
      return nombre.includes(texto) || documento.includes(texto);
    });
  });

  /** Empleados activos que todavía no están afiliados (RF-05). */
  protected readonly sinAfiliar = computed(() => {
    const ids = new Set(this.afiliaciones().map((a) => a.empleado?.idEmpleado));
    return this.empleados().filter((e) => e.activo && !ids.has(e.idEmpleado));
  });

  /* -------------------------- formulario ----------------------- */

  /** Cambia el empleado seleccionado en el formulario de aporte. */
  seleccionarAfiliado(valor: string): void {
    const id = Number(valor);
    const afiliacion = this.afiliaciones().find((a) => a.idAfiliacion === id);
    this.aporte.set({ idAfiliacion: id || undefined, monto: afiliacion?.aporteMensual ?? 0 });
  }

  setMonto(valor: string): void {
    this.aporte.update((a) => ({ ...a, monto: Number(valor) }));
  }

  setPeriodo(valor: string): void {
    this.periodo.set(valor);
    this.api.listarAportesPorPeriodo(valor, true).subscribe({
      next: (lista) => this.aportes.set(lista),
      error: () => {},
    });
  }

  /** RF-06: registra el aporte y recarga el saldo. */
  guardarAporte(): void {
    this.intentadoAporte.set(true);
    const id = this.aporte().idAfiliacion;
    const monto = this.aporte().monto;

    if (!id || !monto || monto <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'Selecciona un afiliado y escribe un monto mayor que cero.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    const nuevo: Aporte = {
      afiliacion: { idAfiliacion: id } as Afiliacion,
      periodo: this.periodo(),
      monto,
      fechaRegistro: '',
    };

    this.api.registrarAporte(nuevo).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Aporte registrado',
          text: `Se acreditaron ${monto.toLocaleString('es-CO')} pesos al período ${this.periodo()}.`,
          confirmButtonText: 'Continuar',
        });
        this.aporte.set({ monto: 0 });
        this.intentadoAporte.set(false);
        this.recargar();
      },
      error: () => {},
    });
  }

  /** RF-05: afilia un empleado al fondo. */
  afiliar(): void {
    this.intentadoAfiliar.set(true);
    const id = this.afiliacion().idEmpleado;
    const aporteMensual = this.afiliacion().aporteMensual;

    if (!id || !aporteMensual || aporteMensual <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Revisa el formulario',
        text: 'Selecciona el empleado y define un aporte mensual mayor que cero.',
        confirmButtonText: 'Entendido',
      });
      return;
    }

    const nueva: Afiliacion = {
      empleado: { idEmpleado: id } as Empleado,
      fechaAfiliacion: new Date().toISOString().slice(0, 10),
      aporteMensual,
      saldoAhorro: 0,
      activo: true,
    } as Afiliacion;

    this.api.afiliar(nueva).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Empleado afiliado',
          text: 'Ya puede solicitar préstamos y registrar aportes.',
          confirmButtonText: 'Continuar',
        });
        this.afiliacion.set({ aporteMensual: 0 });
        this.intentadoAfiliar.set(false);
        this.recargar();
      },
      error: () => {},
    });
  }

  /** Recarga las tres fuentes de datos de la pantalla. */
  private recargar(): void {
    this.api.listarAfiliaciones(true).subscribe({
      next: (lista) => this.afiliaciones.set(lista),
      error: () => {},
    });
    this.api.listarAportesPorPeriodo(this.periodo(), true).subscribe({
      next: (lista) => this.aportes.set(lista),
      error: () => {},
    });
    this.api.listarEmpleados('', true).subscribe({
      next: (lista) => this.empleados.set(lista),
      error: () => {},
    });
  }

  /** Selecciona un afiliado desde la tabla para registrar su aporte. */
  paraAporte(afiliacion: Afiliacion): void {
    this.seleccionarAfiliado(String(afiliacion.idAfiliacion ?? ''));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setEmpleadoAfiliar(valor: string): void {
    this.afiliacion.update((a) => ({ ...a, idEmpleado: Number(valor) || undefined }));
  }

  setAporteMensual(valor: string): void {
    this.afiliacion.update((a) => ({ ...a, aporteMensual: Number(valor) }));
  }

  /** Iniciales del empleado para el avatar. */
  iniciales(empleado?: Empleado): string {
    if (!empleado) return '??';
    return (
      (empleado.nombres?.charAt(0) ?? '') + (empleado.apellidos?.charAt(0) ?? '')
    ).toUpperCase();
  }
}
