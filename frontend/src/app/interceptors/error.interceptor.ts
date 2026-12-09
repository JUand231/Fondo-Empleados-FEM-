import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';

/**
 * Interceptor global de errores: cualquier fallo de la API se muestra al
 * usuario con SweetAlert2 y en español (requisito del taller).
 *
 * El backend devuelve los mensajes de negocio como TEXTO PLANO dentro del
 * HTTP 400 (ManejadorExcepciones → ex.getMessage()), por eso se lee
 * `err.error` directamente.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // Solo alertamos si nadie más está mirando el error (los componentes
      // pueden suscribirse con error para manejarlo ellos).
      Swal.fire({
        icon: 'error',
        title: 'No se pudo completar la operación',
        text: mensajeDe(err),
        confirmButtonText: 'Entendido',
      });
      return throwError(() => err);
    }),
  );
};

/** Extrae el mensaje legible del error (texto plano, JSON o red caída). */
function mensajeDe(err: HttpErrorResponse): string {
  if (typeof err.error === 'string' && err.error.trim()) {
    return err.error;
  }
  if (err.error?.mensaje) {
    return err.error.mensaje;
  }
  if (err.status === 0) {
    return 'No hay conexión con el backend. Verifica que esté corriendo en http://localhost:8080.';
  }
  return `Error inesperado (HTTP ${err.status}).`;
}
