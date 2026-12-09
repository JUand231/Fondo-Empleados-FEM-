import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { errorInterceptor } from './interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // HttpClient con el interceptor que muestra los errores con SweetAlert2
    provideHttpClient(withInterceptors([errorInterceptor])),
    // Formato colombiano para moneda y fechas (salarios en pesos)
    { provide: LOCALE_ID, useValue: 'es-CO' },
  ],
};
