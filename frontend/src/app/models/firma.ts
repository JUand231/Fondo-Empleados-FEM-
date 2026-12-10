/** Firmante de un documento: el empleado o la gerente del fondo. */
export type Firmante = 'empleado' | 'gerente';

/**
 * Registro de firma (tabla `firma`).
 * RF-16: código usado, fecha/hora y estado (pendiente/firmado/vencido).
 */
export interface Firma {
  idFirma: number;
  docTipo: string;
  referenciaId: number;
  firmante: Firmante | string;
  /** Se conserva para la evidencia del taller (RF-16). */
  codigoOtp?: string;
  enviadoEl: string;
  firmadoEl?: string | null;
  estado: 'pendiente' | 'firmado' | 'vencido' | string;
  intentos: number;
}

/**
 * Respuesta de GET /api/prestamos/{id}/firmas (RF-20 / RN-08):
 * quién firmó y quién falta.
 */
export interface EstadoFirmas {
  idPrestamo: number;
  estado: string;
  firmoEmpleado: boolean;
  firmoGerente: boolean;
  /** true solo cuando firmaron AMBOS (RN-08). */
  aprobado: boolean;
  firmas: Firma[];
}
