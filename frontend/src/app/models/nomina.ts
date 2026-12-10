/**
 * RF-21: resultado de POST /api/nomina/generar (idempotente por período).
 */
export interface ResumenNomina {
  periodo: string;
  aportes: number;
  cuotas: number;
  totalDescuentos: number;
  totalRecaudado: number;
}

/** Fila del RF-22: descuento de un empleado en el período. */
export interface FilaReporteNomina {
  idEmpleado: number;
  nombre: string;
  documento: string;
  cargo: string;
  aporte: number;
  cuotas: number;
  total: number;
}

/** Respuesta de GET /api/nomina/{periodo}/reporte (RF-22). */
export interface ReporteNomina {
  periodo: string;
  empleados: FilaReporteNomina[];
  totalDescuentos: number;
  totalRecaudado: number;
}

/** Grupo del RF-23: préstamos agregados por tipo y estado. */
export interface GrupoReportePrestamo {
  tipo: string;
  estado: string;
  cantidad: number;
  montoTotal: number;
  cuotaMensualTotal: number;
}

/** Respuesta de GET /api/reportes/prestamos (RF-23). */
export interface ReportePrestamos {
  totalPrestamos: number;
  montoTotal: number;
  grupos: GrupoReportePrestamo[];
}
