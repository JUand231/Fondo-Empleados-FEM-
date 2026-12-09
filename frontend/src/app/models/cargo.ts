/**
 * Modelo de cargo — coincide con co.sena.fem.model.Cargo del backend.
 * Los nombres de las propiedades son EXACTAMENTE los del JSON (camelCase).
 */
export interface Cargo {
  idCargo?: number;
  nombre: string;
  salario: number;
}
