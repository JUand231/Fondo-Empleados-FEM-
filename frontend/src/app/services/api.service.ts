import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Afiliacion } from '../models/afiliacion';
import { Aporte } from '../models/aporte';
import { Cargo } from '../models/cargo';
import { Empleado } from '../models/empleado';
import { EstadoCuenta } from '../models/estado-cuenta';
import { EstadoFirmas, Firma, Firmante } from '../models/firma';
import {
  ReporteNomina,
  ReportePrestamos,
  ResumenNomina,
} from '../models/nomina';
import { PlanPago } from '../models/plan-pago';
import { Prestamo, SimulacionPrestamo } from '../models/prestamo';
import { RespuestaSolicitud, SolicitudActualizacion } from '../models/solicitud-actualizacion';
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

  /** RF-07: estado de cuenta del afiliado (saldo + préstamos vigentes). */
  estadoCuenta(idEmpleado: number, silencioso = false): Observable<EstadoCuenta> {
    return this.http.get<EstadoCuenta>(
      `${this.base}/afiliaciones/empleado/${idEmpleado}/estado-cuenta`,
      this.opciones(silencioso),
    );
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

  /** RF-08: crea o edita un tipo de préstamo (sin id → POST, con id → PUT). */
  guardarTipoPrestamo(tipo: TipoPrestamo): Observable<TipoPrestamo> {
    return tipo.idTipo
      ? this.http.put<TipoPrestamo>(`${this.base}/tipos-prestamo/${tipo.idTipo}`, tipo)
      : this.http.post<TipoPrestamo>(`${this.base}/tipos-prestamo`, tipo);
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

  /** RF-12: marca o desmarca el descuento por nómina (libranza). */
  cambiarDescuentoNomina(id: number, descuentaNomina: boolean): Observable<Prestamo> {
    return this.http.patch<Prestamo>(
      `${this.base}/prestamos/${id}/descuento-nomina`,
      { descuentaNomina },
    );
  }

  /* ------------------ Firma digital (RF-14 a RF-20) ------------------ */

  /** Quién firmó y quién falta (RN-08: el estado real está en el backend). */
  estadoFirmas(idPrestamo: number, silencioso = false): Observable<EstadoFirmas> {
    return this.http.get<EstadoFirmas>(
      `${this.base}/prestamos/${idPrestamo}/firmas`,
      this.opciones(silencioso),
    );
  }

  /**
   * RF-18 / RF-19: genera el OTP y lo envía por WhatsApp.
   * En modo simulado la respuesta trae `codigoSimulado` para mostrarlo.
   */
  solicitarFirma(
    idPrestamo: number,
    firmante: Firmante,
    telefono?: string,
  ): Observable<{ idFirma: number; codigoSimulado?: string; mensaje: string }> {
    return this.http.post<{ idFirma: number; codigoSimulado?: string; mensaje: string }>(
      `${this.base}/prestamos/${idPrestamo}/firmas`,
      { firmante, telefono },
    );
  }

  /** RF-20: verifica el OTP; con las DOS firmas el préstamo queda aprobado. */
  firmarPrestamo(
    idPrestamo: number,
    firmante: Firmante,
    codigo: string,
  ): Observable<{ firmado: boolean; firmas: EstadoFirmas }> {
    return this.http.post<{ firmado: boolean; firmas: EstadoFirmas }>(
      `${this.base}/prestamos/${idPrestamo}/firmar`,
      { firmante, codigo },
    );
  }

  /* ------------- Actualización de datos con firma (RF-13 a RF-16) ------------- */

  /** RF-13: propone los cambios → quedan PENDIENTES y se envía el OTP (RF-14). */
  solicitarActualizacion(idEmpleado: number, datosNuevos: object): Observable<RespuestaSolicitud> {
    return this.http.post<RespuestaSolicitud>(`${this.base}/actualizaciones`, {
      idEmpleado,
      datosNuevos: JSON.stringify(datosNuevos),
    });
  }

  /** RF-15: con el OTP válido el backend APLICA los cambios (RN-07). */
  aplicarActualizacion(id: number, codigo: string): Observable<SolicitudActualizacion> {
    return this.http.post<SolicitudActualizacion>(
      `${this.base}/actualizaciones/${id}/aplicar`,
      { codigo },
    );
  }

  /** Cancela la solicitud sin aplicar nada. */
  rechazarActualizacion(id: number): Observable<SolicitudActualizacion> {
    return this.http.post<SolicitudActualizacion>(`${this.base}/actualizaciones/${id}/rechazar`, {});
  }

  /** Solicitudes de un empleado (para mostrar "pendiente de firma"). */
  listarActualizaciones(idEmpleado: number, silencioso = false): Observable<SolicitudActualizacion[]> {
    return this.http.get<SolicitudActualizacion[]>(
      `${this.base}/actualizaciones/empleado/${idEmpleado}`,
      this.opciones(silencioso),
    );
  }

  /** Solicitud puntual (para ajustar el reloj del OTP a su vigencia real). */
  obtenerActualizacion(id: number, silencioso = false): Observable<SolicitudActualizacion> {
    return this.http.get<SolicitudActualizacion>(
      `${this.base}/actualizaciones/${id}`,
      this.opciones(silencioso),
    );
  }

  /* -------------------- Nómina y reportes (RF-21 a RF-23) -------------------- */

  /** RF-21: genera los descuentos del período (el backend es idempotente). */
  generarNomina(periodo: string): Observable<ResumenNomina> {
    return this.http.post<ResumenNomina>(`${this.base}/nomina/generar`, { periodo });
  }

  /** RF-22: descuentos por empleado y total recaudado del período. */
  reporteNomina(periodo: string, silencioso = false): Observable<ReporteNomina> {
    return this.http.get<ReporteNomina>(
      `${this.base}/nomina/${periodo}/reporte`,
      this.opciones(silencioso),
    );
  }

  /** RF-23: préstamos agrupados por tipo y estado. */
  reportePrestamos(silencioso = false): Observable<ReportePrestamos> {
    return this.http.get<ReportePrestamos>(
      `${this.base}/reportes/prestamos`,
      this.opciones(silencioso),
    );
  }

  /* ------------------------- Documento en PDF (RF-24) ------------------------- */

  /** RF-24: descarga el pagaré firmado como PDF (blob del backend). */
  descargarPagare(idPrestamo: number): Observable<Blob> {
    return this.http.get(`${this.base}/prestamos/${idPrestamo}/pagare`, {
      responseType: 'blob',
    });
  }
}
