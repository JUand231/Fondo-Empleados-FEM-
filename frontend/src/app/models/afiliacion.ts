import { Empleado } from './empleado';

/**
 * Modelo de afiliación — coincide con co.sena.fem.model.Afiliacion (RF-05).
 * UNIQUE(id_empleado): un empleado solo puede estar afiliado una vez.
 * `saldoAhorro` se incrementa con cada aporte (RF-06).
 */
export interface Afiliacion {
  idAfiliacion?: number;
  empleado: Empleado;
  fechaAfiliacion: string;
  aporteMensual: number;
  saldoAhorro: number;
  activo: boolean;
}
