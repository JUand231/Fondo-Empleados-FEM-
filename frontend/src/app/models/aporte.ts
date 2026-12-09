import { Afiliacion } from './afiliacion';

/**
 * Modelo de aporte mensual — coincide con co.sena.fem.model.Aporte (RF-06).
 * `periodo` tiene el formato 'AAAA-MM' (ej. '2026-11').
 */
export interface Aporte {
  idAporte?: number;
  afiliacion: Afiliacion;
  periodo: string;
  monto: number;
  fechaRegistro: string;
}
