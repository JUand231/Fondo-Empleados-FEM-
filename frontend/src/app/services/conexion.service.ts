import { Injectable, signal } from '@angular/core';

/**
 * Estado de la conexión con el backend, compartido entre el shell (barra
 * superior) y las pantallas que toleran la API caída (dashboard, cartera,
 * fondo): quien hace una petición silenciosa reporta aquí el resultado.
 */
@Injectable({ providedIn: 'root' })
export class ConexionService {
  /** true = API responde · false = sin conexión · null = aún no se sabe. */
  readonly enLinea = signal<boolean | null>(null);

  marcarEnLinea(): void {
    this.enLinea.set(true);
  }

  marcarSinConexion(): void {
    this.enLinea.set(false);
  }
}
