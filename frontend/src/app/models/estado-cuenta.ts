import { Aporte } from './aporte';
import { Empleado } from './empleado';
import { Prestamo } from './prestamo';

/**
 * RF-07: estado de cuenta del afiliado.
 * Respuesta de GET /api/afiliaciones/empleado/{id}/estado-cuenta:
 * saldo de ahorro + aportes históricos + préstamos vigentes.
 */
export interface EstadoCuenta {
  empleado: Empleado;
  afiliacion: {
    idAfiliacion: number;
    fechaAfiliacion: string;
    aporteMensual: number;
    saldoAhorro: number;
    activo: boolean;
  } | null;
  saldoAhorro: number;
  aporteMensual: number;
  totalAportes: number;
  aportes: Aporte[];
  prestamosVigentes: Prestamo[];
  /** Suma de las cuotas de los préstamos vigentes (RF-07 / RN-05). */
  cuotaMensualTotal: number;
}
