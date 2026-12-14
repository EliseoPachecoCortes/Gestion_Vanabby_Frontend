import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnDestroy, OnInit, ViewEncapsulation, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BootstrapCssService } from '../../core/bootstrap-css.service';
import { armarCredenciales, validarCredencialesCampos } from './validaciones';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrl: './login.page.css',
  encapsulation: ViewEncapsulation.None,
})
export class LoginPage implements OnInit, OnDestroy {
  private bs = inject(BootstrapCssService);
  private router = inject(Router);
  private auth = inject(AuthService);

  readonly cargando = signal(false);

  constructor() {
    this.bs.enable();
  }

  ngOnInit(): void {
    if (this.auth.autenticado()) {
      void this.router.navigateByUrl('/inicio');
    }
  }

  ngOnDestroy(): void {
    this.bs.disable();
  }

  /** Al escribir en un campo se retira su mensaje; si no, el navegador seguiría bloqueando el envío. */
  @HostListener('input', ['$event'])
  limpiarMensaje(ev: Event): void {
    (ev.target as HTMLInputElement).setCustomValidity?.('');
  }

  entrar(ev: Event): void {
    ev.preventDefault();
    if (this.cargando()) return;

    const formulario = ev.target as HTMLFormElement;
    const usuario = formulario.elements.namedItem('nombre-usuario') as HTMLInputElement;
    const clave = formulario.elements.namedItem('contrasena') as HTMLInputElement;

    const errores = validarCredencialesCampos(usuario.value, clave.value);

    usuario.setCustomValidity(errores['usuario'] ?? '');
    clave.setCustomValidity(errores['clave'] ?? '');

    if (Object.keys(errores).length) {
      formulario.reportValidity();
      return;
    }

    this.cargando.set(true);

    this.auth.iniciarSesion(armarCredenciales(usuario.value, clave.value)).subscribe({
      next: () => {
        this.cargando.set(false);
        void this.router.navigateByUrl('/inicio');
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        const mensaje = this.obtenerMensajeError(err);
        clave.setCustomValidity(mensaje);
        formulario.reportValidity();
      },
    });
  }

  private obtenerMensajeError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const detalle = err.error?.mensaje ?? err.error?.message ?? err.error?.error;
      if (typeof detalle === 'string' && detalle.trim()) return detalle;
      if (err.status === 401 || err.status === 403) return 'Usuario o contraseña incorrectos.';
      if (err.status === 0) return 'No se pudo conectar con el servidor. Verifica tu conexión o espera a que despierte Render.';
      return `Error del servidor (${err.status}). Intenta de nuevo.`;
    }
    const obj = err as { error?: { mensaje?: string } };
    if (obj?.error?.mensaje) return obj.error.mensaje;
    return err instanceof Error ? err.message : 'No fue posible iniciar sesión.';
  }
}
