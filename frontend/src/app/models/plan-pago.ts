/**
 * Modelo del plan de pagos (tabla de amortización) —
 * coincide con co.sena.fem.model.PlanPago. Una fila por mes (RF-11).
 */
export interface PlanPago {
  idCuota?: number;
  numero: number;
  fechaVencimiento: string;
  saldoInicial: number;
  interes: number;
  abono: number;
  cuota: number;
  saldoFinal: number;
  /** pendiente / pagado */
  estado: string;
  fechaPago?: string | null;
}
