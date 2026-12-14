import { registrarJsonCifrado } from '../utils/cifrado';
import { AvisosApiService } from './avisos-api.service';
import { environment } from '../../../environments/environment';
import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const MOSTRAR_EXITO_HTTP = new HttpContextToken<boolean>(() => false);

/**
 * Las peticiones que lo activen (ver OPCIONES_HTTP_ESCRITURA) no navegan a /http/:codigo ante errores
 * recuperables: el componente muestra el mensaje y conserva los datos. 401, 403, 404, 405 y 5xx siguen navegando.
 */
export const OMITIR_PANTALLA_HTTP = new HttpContextToken<boolean>(() => false);

export const ERROR_CONSULTA_EN_MODULO =
  new HttpContextToken<boolean>(() => false);

const ERRORES_RECUPERABLES = [400, 409, 422];

export const httpInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const avisos = inject(AvisosApiService);

  const baseApi = environment.apiUrl.replace(/\/+$/, '');
  const ruta = solicitud.url.split('?')[0];
  const esNuestraApi = ruta === baseApi || ruta.startsWith(baseApi + '/');
  const esLogin =
    esNuestraApi &&
    ruta === baseApi + '/empleados/login';
  const token = esNuestraApi && !esLogin ? auth.token() : null;
  const tokenSesionEnviado =
    token && !solicitud.headers.has('Authorization') ? token : null;
  const reqConAuth =
    tokenSesionEnviado
      ? solicitud.clone({ setHeaders: { Authorization: `Bearer ${tokenSesionEnviado}` } })
      : solicitud;

  function mostrarEstado(codigo: number): void {
    const destino = `/http/${codigo}`;
    if (router.url !== destino) {
      void router.navigate(['/http', codigo]);
    }
  }

  // Registrar el JSON real sin modificar la solicitud HTTP.
  if (
    esNuestraApi &&
    !esLogin
  ) {
    void registrarJsonCifrado('[HTTP - Hatsune]', {
      metodo: reqConAuth.method,
      ruta,
      datos: reqConAuth.body instanceof FormData
        ? 'Formulario multipart'
        : reqConAuth.body ?? null,
    });
  }

  return siguiente(reqConAuth).pipe(
    tap({
      next: (respuesta) => {
        if (
          respuesta instanceof HttpResponse &&
          respuesta.status >= 200 &&
          respuesta.status <= 299 &&
          reqConAuth.context.get(MOSTRAR_EXITO_HTTP)
        ) {
          mostrarEstado(respuesta.status);
        }
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status >= 400 && error.status <= 599) {
          const esConsultaApi =
            reqConAuth.method === 'GET' &&
            esNuestraApi;

          if (esConsultaApi && error.status === 404) {
            avisos.reportar(reqConAuth.url);
            return;
          }
          const recuperable =
            (reqConAuth.method === 'GET' &&
              error.status >= 500 &&
              reqConAuth.context.get(ERROR_CONSULTA_EN_MODULO)) ||
            (reqConAuth.context.get(OMITIR_PANTALLA_HTTP) &&
              ERRORES_RECUPERABLES.includes(error.status)) ||
            (esLogin && (error.status === 401 || error.status === 403));

          if (error.status === 401 && esNuestraApi && !esLogin && tokenSesionEnviado) {
            auth.cerrarSesionSiToken(tokenSesionEnviado);
            return;
          }

          if (!recuperable) {
            mostrarEstado(error.status);
          }
        }
      },
    }),
  );
};
