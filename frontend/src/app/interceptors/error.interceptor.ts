import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';

/** Cabecera interna: "no alertes por este error" (la quita antes de enviar). */
const CABECERA_SILENCIOSA = 'X-Silencioso';

/**
 * Interceptor global de errores: cualquier fallo de la API se muestra al
 * usuario con SweetAlert2 y en español (requisito del taller).
 *
 * Excepción: si la petición llega con la cabecera `X-Silencioso`, el error
 * NO abre una alerta — lo maneja la pantalla (estado "sin conexión").
 * Así el dashboard no lanza 4 ventanas cuando el backend está apagado.
 *
 * El backend devuelve los mensajes de negocio como TEXTO PLANO dentro del
 * HTTP 400 (ManejadorExcepciones → ex.getMessage()), por eso se lee
 * `err.error` directamente.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const silencioso = req.headers.has(CABECERA_SILENCIOSA);
  const peticion = req.clone({ headers: req.headers.delete(CABECERA_SILENCIOSA) });

  return next(peticion).pipe(
    catchError((err: HttpErrorResponse) => {
      if (!silencioso) {
        Swal.fire({
          icon: 'error',
          title: 'No se pudo completar la operación',
          text: mensajeDe(err),
          confirmButtonText: 'Entendido',
        });
      }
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
