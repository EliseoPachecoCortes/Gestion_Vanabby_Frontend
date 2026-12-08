import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OPCIONES_HTTP, OPCIONES_HTTP_ESCRITURA, RUTAS_API, urlApi } from '../../core/api/api.config';
import {
  OPERACION_SIMULADA,
  RespuestaOperacion,
  convertirError,
  extraerLista,
  normalizarOperacion,
  simulado,
} from '../../core/api/respuesta';
import { limpiarTexto } from '../../core/utils/validaciones';
import {
  Envio,
  EnvioFormulario,
  EnvioPayload,
  EstadoEnvio,
  EstadoEnvioFormulario,
  EstadoEnvioPayload,
  Identificador,
  OpcionRelacionada,
} from '../models/envio.model';

const textoONulo = (valor: string): string | null => {
  const limpio = limpiarTexto(valor);
  return limpio === '' ? null : limpio;
};

const numeroONulo = (valor: string | number | null | undefined): number | null =>
  valor === '' || valor === null || valor === undefined ? null : Number(valor);

/** Formulario -> JSON limpio y tipado (8.3). Se asume que ya pasó validarEnvio. */
export function aPayloadEnvio(datos: EnvioFormulario): EnvioPayload {
  return {
    pedido_id: Number(datos.pedido_id),
    direccion_id: Number(datos.direccion_id),
    empleado_id: numeroONulo(datos.empleado_id),
    costo_envio: numeroONulo(datos.costo_envio),
    fecha_salida: textoONulo(datos.fecha_salida),
    fecha_entrega_real: textoONulo(datos.fecha_entrega_real),
    notas: textoONulo(datos.notas),
  };
}

export function aPayloadEstadoEnvio(datos: EstadoEnvioFormulario): EstadoEnvioPayload {
  return { estado: datos.estado as EstadoEnvio, notas: textoONulo(datos.notas) };
}

/**
 * Envíos. Rutas PROVISIONALES en RUTAS_API.envios (core/api/api.config.ts): no hay contrato.
 * Cuerpo JSON. Con `environment.usarMock` activo no llama al backend (listas vacías y operaciones simuladas).
 * Todavía NO está conectado a EnviosComponent ni al modal de estado.
 * La forma de las filas de catálogo (OpcionRelacionada) debe confirmarse con el contrato.
 */
@Injectable({ providedIn: 'root' })
export class EnviosService {
  private readonly http = inject(HttpClient);
  private readonly rutas = RUTAS_API.envios;

  listar(): Observable<Envio[]> {
    if (environment.usarMock) return simulado<Envio[]>([]);

    return this.http.get<unknown>(urlApi(this.rutas.base), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<Envio>(datos, 'El servidor devolvió envíos inválidos.')),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  crear(datos: EnvioFormulario): Observable<RespuestaOperacion> {
    if (environment.usarMock) return simulado(OPERACION_SIMULADA);

    return this.http.post<unknown>(urlApi(this.rutas.base), aPayloadEnvio(datos), OPCIONES_HTTP_ESCRITURA).pipe(
      map((respuesta) => normalizarOperacion(respuesta)),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  actualizar(envioId: Identificador, datos: EnvioFormulario): Observable<RespuestaOperacion> {
    if (environment.usarMock) return simulado(OPERACION_SIMULADA);

    return this.http.put<unknown>(urlApi(this.rutas.porId(envioId)), aPayloadEnvio(datos), OPCIONES_HTTP_ESCRITURA).pipe(
      map((respuesta) => normalizarOperacion(respuesta)),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  cambiarEstado(envioId: Identificador, datos: EstadoEnvioFormulario): Observable<RespuestaOperacion> {
    if (environment.usarMock) return simulado(OPERACION_SIMULADA);

    return this.http.patch<unknown>(urlApi(this.rutas.estado(envioId)), aPayloadEstadoEnvio(datos), OPCIONES_HTTP_ESCRITURA).pipe(
      map((respuesta) => normalizarOperacion(respuesta)),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  listarPedidos(): Observable<OpcionRelacionada[]> {
    return this.listarOpciones(this.rutas.pedidos, 'pedidos');
  }

  listarDirecciones(): Observable<OpcionRelacionada[]> {
    return this.listarOpciones(this.rutas.direcciones, 'direcciones');
  }

  listarEmpleados(): Observable<OpcionRelacionada[]> {
    return this.listarOpciones(this.rutas.empleados, 'empleados');
  }

  private listarOpciones(ruta: string, nombre: string): Observable<OpcionRelacionada[]> {
    if (environment.usarMock) return simulado<OpcionRelacionada[]>([]);

    return this.http.get<unknown>(urlApi(ruta), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<OpcionRelacionada>(datos, `El servidor devolvió ${nombre} inválidos.`)),
      catchError((error: unknown) => convertirError(error)),
    );
  }
}
