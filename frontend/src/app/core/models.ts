/** DTOs compartidos entre la API REST (/api) y las vistas. */

export interface Cargo {
  idCargo: number;
  nombre: string;
  salario: number;
}

export interface Empleado {
  idEmpleado: number;
  documento: string;
  nombres: string;
  apellidos: string;
  celular: string;
  correo?: string;
  direccion?: string;
  fechaNacimiento: string;
  cargo: Cargo;
  salario: number;
  activo: boolean;
}

export interface TipoPrestamo {
  idTipo: number;
  nombre: string;
  montoMaximo: number;
  plazoMaximo: number;
  tasaAnual: number;
}

export type EstadoPrestamo = 'solicitado' | 'aprobado' | 'en_pago' | 'pagado' | 'rechazado';

export interface Firma {
  idFirma: number;
  docTipo: string;
  referenciaId: number;
  firmante: 'EMPLEADO' | 'GERENTE';
  estado: 'pendiente' | 'firmada';
  firmadoEl?: string;
}

export interface Prestamo {
  idPrestamo: number;
  empleado: Empleado;
  tipo: TipoPrestamo;
  monto: number;
  plazoMeses: number;
  tasaAnual: number;
  cuotaMensual: number;
  estado: EstadoPrestamo;
  libranza: boolean;
  solicitadoEl: string;
  firmas: Firma[];
}

export interface Cuota {
  numero: number;
  fechaVencimiento: string;
  saldoInicial: number;
  interes: number;
  abono: number;
  cuota: number;
  saldoFinal: number;
  estado: 'pendiente' | 'pagado';
}

export interface Afiliacion {
  idAfiliacion: number;
  empleado: Empleado;
  fechaAfiliacion: string;
  aporteMensual: number;
  saldoAhorro: number;
  activo: boolean;
}

export interface DescuentoNomina {
  idDescuento: number;
  periodo: string;
  empleado: Empleado;
  tipo: 'aporte' | 'cuota';
  prestamoId?: number;
  monto: number;
}

export interface DashboardData {
  totalAfiliados: number;
  prestamosPendientes: number;
  recaudadoMes: number;
  saldoCartera: number;
  afiliadosActivos: number;
  cuotasPorMes: { mes: string; valor: number }[];
  ultimosPrestamos: Prestamo[];
}
