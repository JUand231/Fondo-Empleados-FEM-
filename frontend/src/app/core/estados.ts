import { EstadoPrestamo } from './models';

export interface Etiqueta {
  label: string;
  clase: string;
}

/** Colores por estado (RF-23): solicitado gris, aprobado verde, en pago azul, pagado violeta. */
export const ESTADOS_PRESTAMO: Record<EstadoPrestamo, Etiqueta> = {
  solicitado: { label: 'Solicitado', clase: 'badge--grey' },
  aprobado: { label: 'Aprobado', clase: 'badge--ok' },
  en_pago: { label: 'En pago', clase: 'badge--cyan' },
  pagado: { label: 'Pagado', clase: 'badge--violet' },
  rechazado: { label: 'Rechazado', clase: 'badge--danger' },
};

export function etiquetaEstado(estado: EstadoPrestamo): Etiqueta {
  return ESTADOS_PRESTAMO[estado] ?? { label: estado, clase: 'badge--grey' };
}

export function iniciales(nombre: string): string {
  return nombre
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();
}
