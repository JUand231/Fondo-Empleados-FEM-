import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Cargo } from '../models/cargo';
import { Empleado } from '../models/empleado';

/**
 * Único servicio de la API de la aplicación.
 * Aquí vive TODO el HttpClient: los componentes solo llaman estos métodos
 * y manejan el resultado con signals (no se manipula RxJS a mano).
 *
 * Rutas (proxy /api → http://localhost:8080):
 *  GET    /api/empleados          lista (opcional ?buscar= → RF-03)
 *  GET    /api/empleados/{id}     uno solo
 *  POST   /api/empleados          crear (RF-01)
 *  PUT    /api/empleados/{id}     editar (RF-03)
 *  DELETE /api/empleados/{id}     borrado lógico, activo=false (RF-04)
 *  GET    /api/cargos             lista ordenada (para el desplegable)
 *  POST   /api/cargos             crear cargo (RF-02)
 *  PUT    /api/cargos/{id}        editar cargo (RF-02)
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  /* ------------------------- Empleados ------------------------- */

  /** Lista empleados; con texto filtra por documento O apellido (RF-03). */
  listarEmpleados(buscar = ''): Observable<Empleado[]> {
    const params = buscar ? { buscar } : undefined;
    return this.http.get<Empleado[]>(`${this.base}/empleados`, { params });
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
  listarCargos(): Observable<Cargo[]> {
    return this.http.get<Cargo[]>(`${this.base}/cargos`);
  }

  /** Guarda el cargo: sin id lo crea (POST) y con id lo actualiza (PUT). */
  guardarCargo(cargo: Cargo): Observable<Cargo> {
    return cargo.idCargo
      ? this.http.put<Cargo>(`${this.base}/cargos/${cargo.idCargo}`, cargo)
      : this.http.post<Cargo>(`${this.base}/cargos`, cargo);
  }
}
