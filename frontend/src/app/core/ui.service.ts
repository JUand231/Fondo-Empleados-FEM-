import { Injectable, signal } from '@angular/core';

export type ToastKind = 'ok' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  mensaje: string;
}

/**
 * Mensajes de la UI en español (los errores crudos nunca llegan al usuario).
 * Sustituye a SweetAlert2 manteniendo el mismo patrón: UiService.success(...).
 */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  success(mensaje: string): void { this.push('ok', mensaje); }
  error(mensaje: string): void { this.push('error', mensaje); }
  info(mensaje: string): void { this.push('info', mensaje); }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(kind: ToastKind, mensaje: string): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, kind, mensaje }]);
    setTimeout(() => this.dismiss(id), 4500);
  }
}
