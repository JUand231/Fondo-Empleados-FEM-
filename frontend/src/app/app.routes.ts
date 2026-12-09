import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'FEM · Dashboard',
    data: { titulo: 'Panel general' },
    loadComponent: () => import('./pages/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'empleados',
    title: 'FEM · Empleados',
    data: { titulo: 'Empleados' },
    loadComponent: () => import('./pages/empleados.page').then((m) => m.EmpleadosPage),
  },
  {
    path: 'fondo',
    title: 'FEM · Fondo',
    data: { titulo: 'Fondo y aportes' },
    loadComponent: () => import('./pages/fondo.page').then((m) => m.FondoPage),
  },
  {
    path: 'prestamos',
    title: 'FEM · Préstamos',
    data: { titulo: 'Préstamos' },
    loadComponent: () => import('./pages/prestamos.page').then((m) => m.PrestamosPage),
  },
  {
    path: 'prestamos/nuevo',
    title: 'FEM · Nueva solicitud',
    data: { titulo: 'Nueva solicitud de préstamo' },
    loadComponent: () => import('./pages/prestamo-nuevo.page').then((m) => m.PrestamoNuevoPage),
  },
  {
    path: 'prestamos/:id',
    title: 'FEM · Detalle del préstamo',
    data: { titulo: 'Detalle del préstamo' },
    loadComponent: () => import('./pages/prestamo-detalle.page').then((m) => m.PrestamoDetallePage),
  },
  {
    path: 'nomina',
    title: 'FEM · Nómina',
    data: { titulo: 'Descuentos por nómina' },
    loadComponent: () => import('./pages/nomina.page').then((m) => m.NominaPage),
  },
  {
    path: 'firmar',
    title: 'FEM · Firma digital',
    data: { titulo: 'Firma digital OTP' },
    loadComponent: () => import('./pages/firmar.page').then((m) => m.FirmarPage),
  },
  { path: '**', redirectTo: '' },
];
