import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Afiliacion } from '../models/afiliacion';
import { Aporte } from '../models/aporte';
import { Cargo } from '../models/cargo';
import { Empleado } from '../models/empleado';
import { PlanPago } from '../models/plan-pago';
import { Prestamo, SimulacionPrestamo } from '../models/prestamo';
import { TipoPrestamo } from '../models/tipo-prestamo';

/**
 * Único servicio de la API de la aplicación.
 * Aquí vive TODO el HttpClient: los componentes solo llaman estos métodos
 * y manejan el resultado con signals (no se manipula RxJS a mano).
 *
 * Todas las rutas van por el proxy /api → http://localhost:8080.
 *
 * Los métodos aceptan `silencioso = true` cuando la pantalla tolera que el
 * backend esté caído (dashboard, cartera, fondo): en ese caso el interceptor
 * NO abre una alerta y la pantalla pinta su estado "sin conexión".
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  /** Cabecera que le dice al interceptor "no alertes por este error". */
  private static readonly cabeceraSilenciosa = new HttpHeaders({ 'X-Silencioso': '1' });

  private opciones(silencioso: boolean): { headers?: HttpHeaders } {
    return silencioso ? { headers: ApiService.cabeceraSilenciosa } : {};
  }

  /* ------------------------- Empleados ------------------------- */

  /** Lista empleados; con texto filtra por documento O apellido (RF-03). */
  listarEmpleados(buscar = '', silencioso = false): Observable<Empleado[]> {
    const params = buscar ? { buscar } : undefined;
    return this.http.get<Empleado[]>(`${this.base}/empleados`, {
      params,
      ...this.opciones(silencioso),
    });
  }

  /** Trae un empleado por id (para el modo edición del formulario). */
  obtenerEmpleado(id: number): Observable<Empleado> {
    return this.http.get<Empleado>(`${this.base}/empleados/${id}`);
  }

  /** Guarda el empleado: sin id lo crea (POST) y con id lo actualiza (PUT). */
  guardarEmpleado(empleado: Empleado): Observable<Empleado> {
    return empleado.idEmpleado
      ? this.http.put<Empleado>(`${this.base}/empleados/${empleado.idEmpleado}`, empleado)
      : this.http.post<Empleado>(`${this.base}/empleados`, empleado);
  }

  /** Inactivación = borrado lógico: el backend pone activo=false (RF-04). */
  inactivarEmpleado(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/empleados/${id}`);
  }

  /* -------------------------- Cargos --------------------------- */

  /** Lista de cargos ordenada: alimenta el desplegable del formulario. */
  listarCargos(silencioso = false): Observable<Cargo[]> {
    return this.http.get<Cargo[]>(`${this.base}/cargos`, this.opciones(silencioso));
  }

  /** Guarda el cargo: sin id lo crea (POST) y con id lo actualiza (PUT). */
  guardarCargo(cargo: Cargo): Observable<Cargo> {
    return cargo.idCargo
      ? this.http.put<Cargo>(`${this.base}/cargos/${cargo.idCargo}`, cargo)
      : this.http.post<Cargo>(`${this.base}/cargos`, cargo);
  }

  /* -------------------- Fondo: afiliación ---------------------- */

  /** RF-05: afiliados activos con su aporte y saldo de ahorro. */
  listarAfiliaciones(silencioso = false): Observable<Afiliacion[]> {
    return this.http.get<Afiliacion[]>(`${this.base}/afiliaciones`, this.opciones(silencioso));
  }

  /** RF-05: afilia un empleado al fondo (id_empleado único). */
  afiliar(afiliacion: Afiliacion): Observable<Afiliacion> {
    return this.http.post<Afiliacion>(`${this.base}/afiliaciones`, afiliacion);
  }

  /* --------------------- Fondo: aportes ------------------------ */

  /** RF-06: aportes registrados en un período ('AAAA-MM'). */
  listarAportesPorPeriodo(periodo: string, silencioso = false): Observable<Aporte[]> {
    return this.http.get<Aporte[]>(
      `${this.base}/aportes/periodo/${periodo}`,
      this.opciones(silencioso),
    );
  }

  /** RF-06: historial de aportes de un afiliado. */
  listarAportesPorAfiliacion(idAfiliacion: number, silencioso = false): Observable<Aporte[]> {
    return this.http.get<Aporte[]>(
      `${this.base}/aportes/afiliacion/${idAfiliacion}`,
      this.opciones(silencioso),
    );
  }

  /** RF-06: registra un aporte → el backend incrementa saldo_ahorro. */
  registrarAporte(aporte: Aporte): Observable<Aporte> {
    return this.http.post<Aporte>(`${this.base}/aportes`, aporte);
  }

  /* ------------------- Tipos de préstamo ----------------------- */

  /** RF-08: parámetros de los 4 tipos (monto/plazo/tasa máximos). */
  listarTiposPrestamo(silencioso = false): Observable<TipoPrestamo[]> {
    return this.http.get<TipoPrestamo[]>(`${this.base}/tipos-prestamo`, this.opciones(silencioso));
  }

  /* ------------------------ Préstamos -------------------------- */

  /** RF-23: cartera completa (el filtro por estado se hace en la pantalla). */
  listarPrestamos(silencioso = false): Observable<Prestamo[]> {
    return this.http.get<Prestamo[]>(`${this.base}/prestamos`, this.opciones(silencioso));
  }

  /** Detalle de un préstamo (empleado y tipo vienen anidados). */
  obtenerPrestamo(id: number, silencioso = false): Observable<Prestamo> {
    return this.http.get<Prestamo>(`${this.base}/prestamos/${id}`, this.opciones(silencioso));
  }

  /** RF-11: tabla de amortización. */
  planDePagos(id: number, silencioso = false): Observable<PlanPago[]> {
    return this.http.get<PlanPago[]>(`${this.base}/prestamos/${id}/plan`, this.opciones(silencioso));
  }

  /**
   * RF-09: simulador en vivo (no guarda nada).
   * GET /api/prestamos/simular?empleado=&tipo=&monto=&plazo=
   */
  simularPrestamo(
    datos: { empleado?: number; tipo?: number; monto?: number; plazo?: number },
    silencioso = false,
  ): Observable<SimulacionPrestamo> {
    // Solo viajan los parámetros completos (evita mandar "undefined")
    const params: { [clave: string]: string | number } = {};
    if (datos.empleado != null) params['empleado'] = datos.empleado;
    if (datos.tipo != null) params['tipo'] = datos.tipo;
    if (datos.monto != null) params['monto'] = datos.monto;
    if (datos.plazo != null) params['plazo'] = datos.plazo;

    return this.http.get<SimulacionPrestamo>(`${this.base}/prestamos/simular`, {
      params,
      ...this.opciones(silencioso),
    });
  }

  /** RF-09: solicita el préstamo → el backend valida RN-02/03/04/05. */
  solicitarPrestamo(prestamo: Prestamo): Observable<Prestamo> {
    return this.http.post<Prestamo>(`${this.base}/prestamos`, prestamo);
  }
}
