import { Cargo } from './cargo';

/**
 * Modelo de empleado — coincide con co.sena.fem.model.Empleado del backend.
 * `cargo` llega anidado en el JSON y `fechaNacimiento` como 'YYYY-MM-DD'.
 */
export interface Empleado {
  idEmpleado?: number;
  documento: string;
  nombres: string;
  apellidos: string;
  celular: string;
  correo?: string;
  direccion?: string;
  fechaNacimiento: string;
  cargo: Cargo;
  salario: number;
  activo: boolean;
}
