import { Injectable, signal } from '@angular/core';

/** Quién firma el documento (doble firma: RN-08). */
export type Firmante = 'empleado' | 'gerente';

/** Estado de una firma individual. */
export interface Firma {
  firmante: Firmante;
  estado: 'pendiente' | 'firmado';
  firmadoEl?: string;
}

/** Resultado de validar el código OTP (RN-06 / RN-11). */
export interface ResultadoOtp {
  ok: boolean;
  mensaje: string;
  intentos: number;
}

/** Código vigente de un firmante (10 minutos, 3 intentos). */
interface CodigoOtp {
  codigo: string;
  enviadoEl: number;
  intentos: number;
  agotado: boolean;
}

const VIDA_MS = 10 * 60 * 1000; // RN-06: el código vive 10 minutos
const MAX_INTENTOS = 3; // RN-11: 3 fallos → hay que pedir uno nuevo

/**
 * Servicio de firma digital (modo demo) mientras el `FirmaService` del
 * backend (RF-14 a RF-20) no está implementado.
 *
 * Reproduce exactamente el comportamiento que exige el taller:
 *  - RN-06: código aleatorio de 6 dígitos, un solo uso, vence a los 10 min.
 *  - RN-11: código incorrecto no firma; 3 fallos → pedir código nuevo.
 *  - RN-08: el documento queda aprobado solo con las DOS firmas.
 *
 * Cuando el backend tenga `/api/documentos/.../otp` y `/api/firmas/validar`,
 * solo se cambia el interior de esta clase: las pantallas no se tocan.
 */
@Injectable({ providedIn: 'root' })
export class FirmaService {
  /** firmas por documento → clave `${docTipo}:${referenciaId}`. */
  private readonly estado = signal<Record<string, Firma[]>>({});
  /** Códigos OTP vigentes por documento+firmante. */
  private readonly codigos = new Map<string, CodigoOtp>();

  /* ------------------------- consultas ------------------------- */

  /** Las dos firmas de un documento (siempre devuelve el par completo). */
  firmasDe(docTipo: string, referenciaId: string | number): Firma[] {
    const clave = this.clave(docTipo, referenciaId);
    return (
      this.estado()[clave] ?? [
        { firmante: 'empleado', estado: 'pendiente' },
        { firmante: 'gerente', estado: 'pendiente' },
      ]
    );
  }

  /** true cuando el firmante ya firmó. */
  firmo(docTipo: string, referenciaId: string | number, firmante: Firmante): boolean {
    return this.firmasDe(docTipo, referenciaId).some(
      (f) => f.firmante === firmante && f.estado === 'firmado',
    );
  }

  /** RN-08: true cuando firmaron el empleado Y la gerente. */
  aprobado(docTipo: string, referenciaId: string | number): boolean {
    return this.firmo(docTipo, referenciaId, 'empleado') && this.firmo(docTipo, referenciaId, 'gerente');
  }

  /** Avance de firmas para el chip "1/2". */
  contador(docTipo: string, referenciaId: string | number): number {
    return this.firmasDe(docTipo, referenciaId).filter((f) => f.estado === 'firmado').length;
  }

  /* --------------------- generar / validar --------------------- */

  /**
   * RN-06: genera un código nuevo de 6 dígitos, lo deja vigente 10 minutos
   * y reinicia los intentos. Devuelve el código (en modo simulado el
   * frontend lo muestra en pantalla; el backend lo enviaría por WhatsApp).
   */
  generarCodigo(docTipo: string, referenciaId: string | number, firmante: Firmante): string {
    const codigo = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    this.codigos.set(this.claveFirmante(docTipo, referenciaId, firmante), {
      codigo,
      enviadoEl: Date.now(),
      intentos: 0,
      agotado: false,
    });
    return codigo;
  }

  /**
   * RN-06 / RN-11: valida el código ingresado.
   *  - vencido o agotado → no firma y pide uno nuevo;
   *  - incorrecto → suma intento (máx. 3);
   *  - correcto → registra la firma con fecha y hora.
   */
  validar(
    docTipo: string,
    referenciaId: string | number,
    firmante: Firmante,
    codigoIngresado: string,
  ): ResultadoOtp {
    const clave = this.claveFirmante(docTipo, referenciaId, firmante);
    const vigente = this.codigos.get(clave);

    if (!vigente || vigente.agotado) {
      return { ok: false, mensaje: 'No hay un código vigente. Solicita uno nuevo.', intentos: 0 };
    }
    if (Date.now() - vigente.enviadoEl > VIDA_MS) {
      vigente.agotado = true;
      return { ok: false, mensaje: 'El código venció (10 minutos). Solicita uno nuevo.', intentos: vigente.intentos };
    }
    if (codigoIngresado !== vigente.codigo) {
      vigente.intentos += 1;
      if (vigente.intentos >= MAX_INTENTOS) {
        vigente.agotado = true;
        return {
          ok: false,
          mensaje: `Código incorrecto. Intento ${vigente.intentos} de ${MAX_INTENTOS}: pide un código nuevo.`,
          intentos: vigente.intentos,
        };
      }
      return {
        ok: false,
        mensaje: `Código incorrecto. Intento ${vigente.intentos} de ${MAX_INTENTOS}.`,
        intentos: vigente.intentos,
      };
    }

    this.registrar(docTipo, referenciaId, firmante);
    this.codigos.delete(clave); // un solo uso
    return { ok: true, mensaje: 'Firma registrada correctamente.', intentos: vigente.intentos };
  }

  /** Minutos restantes del código (para el contador de la pantalla). */
  restanteMs(docTipo: string, referenciaId: string | number, firmante: Firmante): number {
    const vigente = this.codigos.get(this.claveFirmante(docTipo, referenciaId, firmante));
    if (!vigente) return 0;
    return Math.max(0, VIDA_MS - (Date.now() - vigente.enviadoEl));
  }

  /** Código vigente (solo para mostrarlo en modo simulado). */
  codigoVigente(docTipo: string, referenciaId: string | number, firmante: Firmante): string | null {
    const vigente = this.codigos.get(this.claveFirmante(docTipo, referenciaId, firmante));
    return vigente && !vigente.agotado ? vigente.codigo : null;
  }

  /* ------------------------ mutaciones ------------------------- */

  /** Registra la firma con fecha/hora y, con las dos, aprueba (RN-08). */
  private registrar(docTipo: string, referenciaId: string | number, firmante: Firmante): void {
    const clave = this.clave(docTipo, referenciaId);
    const actuales = this.firmasDe(docTipo, referenciaId).map((f) => ({ ...f }));
    const existente = actuales.find((f) => f.firmante === firmante);

    if (existente) {
      existente.estado = 'firmado';
      existente.firmadoEl = new Date().toLocaleString('es-CO', { hour12: false });
    } else {
      actuales.push({
        firmante,
        estado: 'firmado',
        firmadoEl: new Date().toLocaleString('es-CO', { hour12: false }),
      });
    }
    this.estado.update((actual) => ({ ...actual, [clave]: actuales }));
  }

  private clave(docTipo: string, referenciaId: string | number): string {
    return `${docTipo}:${referenciaId}`;
  }

  private claveFirmante(
    docTipo: string,
    referenciaId: string | number,
    firmante: Firmante,
  ): string {
    return `${this.clave(docTipo, referenciaId)}:${firmante}`;
  }
}
