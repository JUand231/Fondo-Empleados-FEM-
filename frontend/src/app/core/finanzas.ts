import { Cuota } from './models';

/** Tasa nominal anual -> tasa mensual (sistema francés). */
export function tasaMensual(tasaAnual: number): number {
  return tasaAnual / 100 / 12;
}

/** RN-03 · Cuota mensual fija: C = V · i / (1 - (1+i)^-n) */
export function calcularCuota(monto: number, plazoMeses: number, tasaAnual: number): number {
  if (monto <= 0 || plazoMeses <= 0) return 0;
  const i = tasaMensual(tasaAnual);
  if (i === 0) return monto / plazoMeses;
  return (monto * i) / (1 - Math.pow(1 + i, -plazoMeses));
}

/** RN-05 · Capacidad de endeudamiento: máximo 35% del salario para cuotas. */
export const LIMITE_ENDEUDAMIENTO = 0.35;

export function capacidadMaxima(salario: number): number {
  return salario * 0.35;
}

export function porcentajeEndeudamiento(cuota: number, salario: number): number {
  if (salario <= 0) return 0;
  return (cuota / salario) * 100;
}

/** RN-04 · Tabla de amortización (sistema francés), una fila por mes. */
export function generarPlanPago(
  monto: number,
  plazoMeses: number,
  tasaAnual: number,
  fechaInicio = new Date()
): Cuota[] {
  const i = tasaMensual(tasaAnual);
  const cuota = calcularCuota(monto, plazoMeses, tasaAnual);
  const filas: Cuota[] = [];
  let saldo = monto;

  for (let n = 1; n <= plazoMeses; n++) {
    const interes = saldo * i;
    const abono = cuota - interes;
    const saldoFinal = Math.max(0, saldo - abono);

    const venc = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth() + n, 1);

    filas.push({
      numero: n,
      fechaVencimiento: venc.toISOString().slice(0, 10),
      saldoInicial: round2(saldo),
      interes: round2(interes),
      abono: round2(abono),
      cuota: round2(cuota),
      saldoFinal: round2(saldoFinal),
      estado: 'pendiente',
    });

    saldo = saldoFinal;
  }

  return filas;
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function money(v: number, moneda = 'COP'): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(v || 0);
}

export function numero(v: number, decimales = 0): string {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(v || 0);
}
