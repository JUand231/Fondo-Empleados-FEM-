import { Routes } from '@angular/router';
import { EmpleadosPage } from './pages/empleados/empleados.page';
import { EmpleadoFormPage } from './pages/empleados/empleado-form/empleado-form.page';
import { CargosPage } from './pages/cargos/cargos.page';

/**
 * Rutas de la aplicación (Sesión 1: empleados y cargos).
 * Cada pantalla es un componente standalone; el formulario se comparte
 * entre "nuevo" y "editar" (misma ruta con parámetro :id).
 */
export const routes: Routes = [
  { path: 'empleados', component: EmpleadosPage },
  { path: 'empleados/nuevo', component: EmpleadoFormPage },
  { path: 'empleados/:id/editar', component: EmpleadoFormPage },
  { path: 'cargos', component: CargosPage },
  { path: '', redirectTo: 'empleados', pathMatch: 'full' },
  { path: '**', redirectTo: 'empleados' },
];
