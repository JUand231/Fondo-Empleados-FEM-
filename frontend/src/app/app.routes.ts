import { Routes } from '@angular/router';
import { DashboardPage } from './pages/dashboard/dashboard.page';
import { EmpleadosPage } from './pages/empleados/empleados.page';
import { EmpleadoFormPage } from './pages/empleados/empleado-form/empleado-form.page';
import { EstadoCuentaPage } from './pages/estado-cuenta/estado-cuenta.page';
import { CargosPage } from './pages/cargos/cargos.page';
import { FondoPage } from './pages/fondo/fondo.page';
import { PrestamosPage } from './pages/prestamos/prestamos.page';
import { PrestamoNuevoPage } from './pages/prestamos/prestamo-nuevo/prestamo-nuevo.page';
import { PrestamoDetallePage } from './pages/prestamos/prestamo-detalle/prestamo-detalle.page';
import { TiposPrestamoPage } from './pages/tipos-prestamo/tipos-prestamo.page';
import { FirmarPage } from './pages/firmar/firmar.page';
import { NominaPage } from './pages/nomina/nomina.page';

/**
 * Rutas de la aplicación.
 * Cada pantalla es un componente standalone; el formulario de empleado se
 * comparte entre "nuevo" y "editar" (misma ruta con parámetro :id).
 *
 * Ojo: `/prestamos/nuevo` se declara ANTES que `/prestamos/:id` para que
 * "nuevo" no se capture como si fuera un id. Igual con
 * `/empleados/nuevo` frente a `/empleados/:id/...`.
 */
export const routes: Routes = [
  { path: '', component: DashboardPage },

  { path: 'empleados', component: EmpleadosPage },
  { path: 'empleados/nuevo', component: EmpleadoFormPage },
  { path: 'empleados/:id/editar', component: EmpleadoFormPage },
  // RF-07: estado de cuenta del afiliado
  { path: 'empleados/:id/estado-cuenta', component: EstadoCuentaPage },
  { path: 'cargos', component: CargosPage },

  { path: 'fondo', component: FondoPage },

  // RF-08: parametrización de los tipos de préstamo
  { path: 'tipos-prestamo', component: TiposPrestamoPage },

  { path: 'prestamos', component: PrestamosPage },
  { path: 'prestamos/nuevo', component: PrestamoNuevoPage },
  { path: 'prestamos/:id', component: PrestamoDetallePage },

  { path: 'firmar', component: FirmarPage },
  { path: 'nomina', component: NominaPage },

  { path: '**', redirectTo: '' },
];
