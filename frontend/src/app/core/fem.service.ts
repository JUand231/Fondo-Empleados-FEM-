import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, delay } from 'rxjs/operators';
import {
  Afiliacion, Cargo, Cuota, DashboardData, Empleado, Prestamo, TipoPrestamo,
} from './models';
import { AFILIACIONES, CARGOS, EMPLEADOS, PRESTAMOS, TIPOS_PRESTAMO } from './demo.data';
import { calcularCuota, generarPlanPago, round2 } from './finanzas';

const API = '/api';

/**
 * Capa de acceso a datos.
 * Intenta hablar con Spring Boot (/api); si el backend no está corriendo,
 * cae en los datos de demostración para que el diseño se pueda recorrer completo.
 */
@Injectable({ providedIn: 'root' })
export class FemService {
  private http = inject(HttpClient);

  /** OTP simulado visible en pantalla (modo demo del taller). */
  readonly otpDemo = '246810';

  /* ---------------- Dashboard ---------------- */
  dashboard(): Observable<DashboardData> {
    const demo: DashboardData = {
      totalAfiliados: AFILIACIONES.length,
      prestamosPendientes: PRESTAMOS.filter((p) => p.estado === 'solicitado').length,
      recaudadoMes: 1450000,
      saldoCartera: PRESTAMOS
        .filter((p) => p.estado !== 'pagado')
        .reduce((s, p) => s + p.monto, 0),
      afiliadosActivos: EMPLEADOS.filter((x) => x.activo).length,
      cuotasPorMes: [
        { mes: 'Jul', valor: 780000 }, { mes: 'Ago', valor: 940000 },
        { mes: 'Sep', valor: 860000 }, { mes: 'Oct', valor: 1120000 },
        { mes: 'Nov', valor: 1280000 }, { mes: 'Dic', valor: 1450000 },
      ],
      ultimosPrestamos: PRESTAMOS.slice(0, 4),
    };
    return this.get('/dashboard', demo);
  }

  /* ---------------- Empleados ---------------- */
  empleados(buscar = ''): Observable<Empleado[]> {
    const q = buscar.trim().toLowerCase();
    const demo = EMPLEADOS.filter(
      (x) =>
        !q ||
        x.documento.includes(q) ||
        x.nombres.toLowerCase().includes(q) ||
        x.apellidos.toLowerCase().includes(q)
    );
    return this.get(`/empleados?buscar=${encodeURIComponent(buscar)}`, demo);
  }

  cargos(): Observable<Cargo[]> {
    return this.get('/cargos', CARGOS);
  }

  guardarEmpleado(empleado: Empleado): Observable<Empleado> {
    // Si ya tiene id es una edición: el fallback debe devolver el MISMO id para que la
    // pantalla pueda ubicar la fila a actualizar (si no, "actualiza" y no cambia nada).
    const id =
      empleado.idEmpleado ?? Math.max(...EMPLEADOS.map((x) => x.idEmpleado)) + 1;
    return this.post('/empleados', empleado, {
      ...empleado,
      idEmpleado: id,
      activo: empleado.activo ?? true,
    });
  }

  /* ---------------- Préstamos ---------------- */
  tiposPrestamo(): Observable<TipoPrestamo[]> {
    return this.get('/tipos-prestamo', TIPOS_PRESTAMO);
  }

  prestamos(estado = ''): Observable<Prestamo[]> {
    const demo = PRESTAMOS.filter((p) => !estado || p.estado === estado);
    return this.get(`/prestamos?estado=${estado}`, demo);
  }

  prestamo(id: number): Observable<Prestamo | undefined> {
    return this.get(`/prestamos/${id}`, PRESTAMOS.find((p) => p.idPrestamo === id));
  }

  planPago(id: number): Observable<Cuota[]> {
    const p = PRESTAMOS.find((x) => x.idPrestamo === id);
    const demo = p ? generarPlanPago(p.monto, p.plazoMeses, p.tasaAnual) : [];
    return this.get(`/prestamos/${id}/plan-pago`, demo);
  }

  /** RF-09 · cuota en vivo sin guardar (simulador del formulario). */
  simular(monto: number, plazo: number, tasaAnual: number): number {
    return round2(calcularCuota(monto, plazo, tasaAnual));
  }

  solicitarPrestamo(data: Partial<Prestamo>): Observable<Prestamo> {
    const demo: Prestamo = {
      idPrestamo: 900,
      empleado: EMPLEADOS[0],
      tipo: TIPOS_PRESTAMO[0],
      monto: data.monto ?? 0,
      plazoMeses: data.plazoMeses ?? 0,
      tasaAnual: data.tasaAnual ?? 18.5,
      cuotaMensual: data.cuotaMensual ?? 0,
      estado: 'solicitado',
      libranza: false,
      solicitadoEl: new Date().toISOString().slice(0, 10),
      firmas: [
        { idFirma: 1, docTipo: 'prestamo', referenciaId: 900, firmante: 'EMPLEADO', estado: 'pendiente' },
        { idFirma: 2, docTipo: 'prestamo', referenciaId: 900, firmante: 'GERENTE', estado: 'pendiente' },
      ],
    };
    return this.post('/prestamos', data, demo);
  }

  /* ---------------- Fondo ---------------- */
  afiliaciones(): Observable<Afiliacion[]> {
    return this.get('/afiliaciones', AFILIACIONES);
  }

  /* ---------------- Firma OTP ---------------- */
  enviarOtp(docTipo: string, referenciaId: number, firmante: string): Observable<{ ok: boolean; mensaje: string }> {
    return this.post(`/documentos/${docTipo}/${referenciaId}/firmantes/${firmante}/otp`, {}, {
      ok: true,
      mensaje: 'Código enviado por WhatsApp',
    });
  }

  verificarOtp(docTipo: string, referenciaId: number, firmante: string, codigo: string): Observable<{ ok: boolean; mensaje: string }> {
    const ok = codigo === this.otpDemo;
    return of({ ok, mensaje: ok ? 'Documento firmado correctamente' : 'Código incorrecto' }).pipe(delay(450));
  }

  /* ---------------- Genéricos ---------------- */
  private get<T>(path: string, demo: T): Observable<T> {
    return this.http.get<T>(API + path).pipe(
      catchError(() => of(demo).pipe(delay(250)))
    );
  }

  private post<T>(path: string, body: unknown, demo: T): Observable<T> {
    return this.http.post<T>(API + path, body).pipe(
      catchError(() => of(demo).pipe(delay(350)))
    );
  }
}
