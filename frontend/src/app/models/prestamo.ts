import { Empleado } from './empleado';
import { TipoPrestamo } from './tipo-prestamo';

/** Estados posibles del préstamo (máquina de estados del taller). */
export type EstadoPrestamo = 'solicitado' | 'aprobado' | 'en_pago' | 'pagado';

/**
 * Modelo de préstamo — coincide con co.sena.fem.model.Prestamo.
 * RN-08: queda `aprobado` solo con las DOS firmas (empleado y gerente).
 * RN-10: los préstamos nunca se eliminan.
 */
export interface Prestamo {
  idPrestamo?: number;
  empleado: Empleado;
  tipo: TipoPrestamo;
  monto: number;
  plazoMeses: number;
  /** Tasa mensual congelada al momento de solicitar. */
  tasa: number;
  cuotaMensual: number;
  /** RF-12: libranza → descuento por nómina. */
  descuentaNomina: boolean;
  estado: EstadoPrestamo | string;
  fechaSolicitud: string;
}

/**
 * Respuesta de GET /api/prestamos/simular (no guarda nada):
 * el semáforo de endeudamiento de la pantalla "Nueva solicitud".
 */
export interface SimulacionPrestamo {
  cuotaMensual: number | null;
  porcentajeSalario: number;
  valido: boolean;
  mensaje: string;
}
