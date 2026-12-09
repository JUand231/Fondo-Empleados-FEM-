/**
 * Modelo de tipo de préstamo — coincide con co.sena.fem.model.TipoPrestamo.
 * RF-08: parametrización de los 4 tipos (Vehículo, Libre, Educativo, Libranza).
 * `tasa` está en % mensual (1.20 = 1.2 % mensual).
 */
export interface TipoPrestamo {
  idTipo?: number;
  nombre: string;
  montoMax: number;
  plazoMax: number;
  tasa: number;
}
