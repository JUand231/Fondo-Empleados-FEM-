import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FemService } from '../core/fem.service';
import { UiService } from '../core/ui.service';
import { Prestamo } from '../core/models';
import { money } from '../core/finanzas';

type Estado = 'idle' | 'enviado' | 'verificando' | 'exito';

/**
 * RF-15 · RF-18 · RF-19 · RN-06 · RN-11
 * Pantalla de firma con código de un solo uso (OTP) enviado por WhatsApp.
 */
@Component({
  selector: 'app-firmar',
  imports: [FormsModule, RouterLink],
  styleUrl: './firmar.page.scss',
  templateUrl: './firmar.page.html',
})
export class FirmarPage implements OnInit, OnDestroy {
  private api = inject(FemService);
  private ui = inject(UiService);

  protected readonly money = money;
  protected readonly otpDemo = this.api.otpDemo;

  protected prestamos = signal<Prestamo[]>([]);
  protected estado = signal<Estado>('idle');
  protected seleccion = signal<number>(0);
  protected firmante = signal<'EMPLEADO' | 'GERENTE'>('EMPLEADO');

  protected digitos = signal<string[]>(['', '', '', '', '', '']);
  protected segundos = signal(600);
  protected intentos = signal(0);
  protected mensaje = signal('');

  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.api.prestamos().subscribe((list) => {
      this.prestamos.set(list.filter((p) => p.estado !== 'pagado'));
    });
  }

  ngOnDestroy(): void {
    this.detener();
  }

  protected get pendiente(): Prestamo | undefined {
    return this.prestamos()[this.seleccion()];
  }

  protected get restante(): string {
    const s = Math.max(0, this.segundos());
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  protected get puedeReenviar(): boolean {
    return this.estado() !== 'idle' && this.intentos() < 3;
  }

  enviar(): void {
    if (!this.pendiente) return;

    const celular = this.pendiente.empleado.celular;
    this.api.enviarOtp('prestamo', this.pendiente.idPrestamo, this.firmante()).subscribe(() => {
      this.estado.set('enviado');
      this.digitos.set(['', '', '', '', '', '']);
      this.mensaje.set(`Se envió un código de 6 dígitos al celular terminado en ${celular.slice(-4)}.`);
      this.ui.info('Código enviado por WhatsApp.');
      this.iniciarContador();
    });
  }

  reenviar(): void {
    if (!this.puedeReenviar) return;
    const n = this.intentos() + 1;
    this.enviar();
    this.mensaje.set(`Código reenviado. Intento ${n} de 3.`);
  }

  digito(i: number, valor: string): void {
    const v = valor.replace(/\D/g, '').slice(-1);
    this.digitos.update((d) => {
      const copia = [...d];
      copia[i] = v;
      return copia;
    });
    if (v && i < 5) {
      document.getElementById(`otp-${i + 1}`)?.focus();
    }
    if (this.digitos().every((x) => x !== '')) this.verificar();
  }

  retroceso(i: number, evento: Event): void {
    if ((evento as KeyboardEvent).key === 'Backspace' && !this.digitos()[i] && i > 0) {
      document.getElementById(`otp-${i - 1}`)?.focus();
    }
  }

  pegar(evento: Event): void {
    const texto = (evento as ClipboardEvent).clipboardData?.getData('text') ?? '';
    const solo = texto.replace(/\D/g, '').slice(0, 6);
    if (!solo) return;
    evento.preventDefault();
    const d = ['', '', '', '', '', ''];
    solo.split('').forEach((c, idx) => (d[idx] = c));
    this.digitos.set(d);
    document.getElementById(`otp-${Math.min(solo.length, 5)}`)?.focus();
    if (solo.length === 6) this.verificar();
  }

  verificar(): void {
    const codigo = this.digitos().join('');
    if (codigo.length < 6 || !this.pendiente) return;

    this.estado.set('verificando');
    this.api
      .verificarOtp('prestamo', this.pendiente.idPrestamo, this.firmante(), codigo)
      .subscribe((res) => {
        if (res.ok) {
          this.detener();
          this.estado.set('exito');
          this.mensaje.set('Documento firmado. La firma quedó registrada con fecha y hora.');
          this.ui.success('Firma registrada correctamente.');
        } else {
          const n = this.intentos() + 1;
          this.intentos.set(n);
          this.estado.set('enviado');
          this.digitos.set(['', '', '', '', '', '']);
          document.getElementById('otp-0')?.focus();
          this.mensaje.set(
            n >= 3
              ? 'Código incorrecto. Límite de intentos alcanzado: solicita un código nuevo (RN-11).'
              : `Código incorrecto. Intento ${n} de 3.`
          );
          this.ui.error(n >= 3 ? 'Demasiados intentos: solicita un código nuevo.' : 'Código incorrecto.');
        }
      });
  }

  cambiarFirmante(tipo: 'EMPLEADO' | 'GERENTE'): void {
    this.firmante.set(tipo);
    this.detener();
    this.estado.set('idle');
    this.digitos.set(['', '', '', '', '', '']);
    this.mensaje.set('');
    this.intentos.set(0);
  }

  private iniciarContador(): void {
    this.detener();
    this.segundos.set(600);
    this.timer = setInterval(() => {
      this.segundos.update((v) => v - 1);
      if (this.segundos() <= 0) {
        this.detener();
        this.mensaje.set('El código expiró. Solicita uno nuevo.');
        this.ui.error('El código expiró.');
        this.estado.set('idle');
      }
    }, 1000);
  }

  private detener(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
