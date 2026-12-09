import { Afiliacion, Cargo, Empleado, Prestamo, TipoPrestamo } from './models';

/** Datos de demostración: se usan cuando el backend no está corriendo. */

export const CARGOS: Cargo[] = [
  { idCargo: 1, nombre: 'Analista de Sistemas', salario: 4200000 },
  { idCargo: 2, nombre: 'Técnico de Mantenimiento', salario: 2800000 },
  { idCargo: 3, nombre: 'Auxiliar Administrativo', salario: 1900000 },
  { idCargo: 4, nombre: 'Profesional de Recursos Humanos', salario: 3600000 },
  { idCargo: 5, nombre: 'Coordinador de Operaciones', salario: 5100000 },
];

const e = (
  id: number,
  doc: string,
  nombres: string,
  apellidos: string,
  celular: string,
  cargo: number,
  salario: number,
  activo = true
): Empleado => ({
  idEmpleado: id,
  documento: doc,
  nombres,
  apellidos,
  celular,
  correo: `${nombres.split(' ')[0].toLowerCase()}.${apellidos.split(' ')[0].toLowerCase()}@sena.edu.co`,
  direccion: 'Boyacá, Colombia',
  fechaNacimiento: '1994-05-12',
  cargo: CARGOS[cargo - 1],
  salario,
  activo,
});

export const EMPLEADOS: Empleado[] = [
  e(1, '1032456789', 'Laura', 'Gómez Ruiz', '3001234567', 1, 4200000),
  e(2, '1015987654', 'Andrés', 'Martínez Peña', '3107654321', 2, 2800000),
  e(3, '1098765432', 'Sofía', 'Hernández Díaz', '3201112233', 4, 3600000),
  e(4, '80123456', 'Carlos', 'Ramírez León', '3155556677', 5, 5100000),
  e(5, '1023456789', 'Valentina', 'Torres Gómez', '3018889999', 3, 1900000),
  e(6, '1087654321', 'Jorge', 'Castaño Vargas', '3172223344', 2, 2800000),
  e(7, '1056789012', 'Daniela', 'Ortiz Sanz', '3134445566', 1, 4200000),
  e(8, '1076543219', 'Mateo', 'Beltrán Cruz', '3189990001', 3, 1900000, false),
];

export const TIPOS_PRESTAMO: TipoPrestamo[] = [
  { idTipo: 1, nombre: 'Libre destinación', montoMaximo: 20000000, plazoMaximo: 36, tasaAnual: 18.5 },
  { idTipo: 2, nombre: 'Vehículo', montoMaximo: 60000000, plazoMaximo: 60, tasaAnual: 15.9 },
  { idTipo: 3, nombre: 'Educativo', montoMaximo: 25000000, plazoMaximo: 48, tasaAnual: 12.5 },
  { idTipo: 4, nombre: 'Por libranza', montoMaximo: 30000000, plazoMaximo: 48, tasaAnual: 16.2 },
];

export const PRESTAMOS: Prestamo[] = [
  {
    idPrestamo: 101, empleado: EMPLEADOS[0], tipo: TIPOS_PRESTAMO[0],
    monto: 12000000, plazoMeses: 24, tasaAnual: 18.5, cuotaMensual: 606738,
    estado: 'en_pago', libranza: false, solicitadoEl: '2026-03-11',
    firmas: [
      { idFirma: 1, docTipo: 'prestamo', referenciaId: 101, firmante: 'EMPLEADO', estado: 'firmada', firmadoEl: '2026-03-11 09:14' },
      { idFirma: 2, docTipo: 'prestamo', referenciaId: 101, firmante: 'GERENTE', estado: 'firmada', firmadoEl: '2026-03-11 10:02' },
    ],
  },
  {
    idPrestamo: 102, empleado: EMPLEADOS[1], tipo: TIPOS_PRESTAMO[3],
    monto: 8000000, plazoMeses: 18, tasaAnual: 16.2, cuotaMensual: 517442,
    estado: 'solicitado', libranza: true, solicitadoEl: '2026-11-28',
    firmas: [
      { idFirma: 3, docTipo: 'prestamo', referenciaId: 102, firmante: 'EMPLEADO', estado: 'firmada', firmadoEl: '2026-11-28 16:40' },
      { idFirma: 4, docTipo: 'prestamo', referenciaId: 102, firmante: 'GERENTE', estado: 'pendiente' },
    ],
  },
  {
    idPrestamo: 103, empleado: EMPLEADOS[2], tipo: TIPOS_PRESTAMO[2],
    monto: 15000000, plazoMeses: 36, tasaAnual: 12.5, cuotaMensual: 505141,
    estado: 'solicitado', libranza: false, solicitadoEl: '2026-12-01',
    firmas: [
      { idFirma: 5, docTipo: 'prestamo', referenciaId: 103, firmante: 'EMPLEADO', estado: 'pendiente' },
      { idFirma: 6, docTipo: 'prestamo', referenciaId: 103, firmante: 'GERENTE', estado: 'pendiente' },
    ],
  },
  {
    idPrestamo: 104, empleado: EMPLEADOS[3], tipo: TIPOS_PRESTAMO[1],
    monto: 45000000, plazoMeses: 48, tasaAnual: 15.9, cuotaMensual: 1104937,
    estado: 'aprobado', libranza: true, solicitadoEl: '2026-10-05',
    firmas: [
      { idFirma: 7, docTipo: 'prestamo', referenciaId: 104, firmante: 'EMPLEADO', estado: 'firmada', firmadoEl: '2026-10-05 11:20' },
      { idFirma: 8, docTipo: 'prestamo', referenciaId: 104, firmante: 'GERENTE', estado: 'firmada', firmadoEl: '2026-10-05 15:47' },
    ],
  },
  {
    idPrestamo: 105, empleado: EMPLEADOS[6], tipo: TIPOS_PRESTAMO[0],
    monto: 5000000, plazoMeses: 12, tasaAnual: 18.5, cuotaMensual: 466915,
    estado: 'pagado', libranza: false, solicitadoEl: '2025-06-20',
    firmas: [
      { idFirma: 9, docTipo: 'prestamo', referenciaId: 105, firmante: 'EMPLEADO', estado: 'firmada', firmadoEl: '2025-06-20 08:05' },
      { idFirma: 10, docTipo: 'prestamo', referenciaId: 105, firmante: 'GERENTE', estado: 'firmada', firmadoEl: '2025-06-20 09:31' },
    ],
  },
];

export const AFILIACIONES: Afiliacion[] = EMPLEADOS.filter((x) => x.activo).slice(0, 6).map((empleado, i) => ({
  idAfiliacion: i + 1,
  empleado,
  fechaAfiliacion: '2024-02-01',
  aporteMensual: 120000,
  saldoAhorro: [1440000, 960000, 1680000, 2160000, 600000, 840000][i],
  activo: true,
}));
