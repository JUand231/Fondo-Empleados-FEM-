import { Empleado } from './empleado';

/**
 * RF-13: solicitud de actualización de datos personales.
 * Los cambios quedan en `datosNuevos` (JSON) y NO se aplican hasta que
 * el empleado firma con el OTP válido (RF-15 / RN-07).
 */
export interface SolicitudActualizacion {
  idActualizacion: number;
  empleado: Empleado;
  /** JSON con los campos modificados: {"celular":"...","correo":"..."} */
  datosNuevos: string;
  estado: 'pendiente' | 'aplicada' | 'rechazada' | string;
  creadoEl: string;
  aplicadoEl?: string | null;
}

/**
 * Respuesta de POST /api/actualizaciones (paso 1).
 * `codigoSimulado` solo existe con fem.whatsapp.proveedor=simulado:
 * en modo real el OTP viaja únicamente por WhatsApp (RF-14).
 */
export interface RespuestaSolicitud {
  solicitud: SolicitudActualizacion;
  mensaje?: string;
  codigoSimulado?: string;
}
