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
  limpiarCuerpo,
  normalizarOperacion,
  simulado,
} from '../../core/api/respuesta';
import { limpiarTexto } from '../../core/utils/validaciones';
import {
  CorteCajaPayload,
  ExportacionPayload,
  FacturaPayload,
  MetodoPago,
  Pago,
  PagoFormulario,
  PagoPayload,
  TicketPayload,
  VentaPago,
} from '../models/pago.model';

const textoONulo = (valor: string): string | null => {
  const limpio = limpiarTexto(valor);
  return limpio === '' ? null : limpio;
};

/** Formulario -> JSON limpio y tipado (8.3). Se asume que ya pasó validarPago. */
export function aPayloadPago(datos: PagoFormulario, tipoMetodo: string): PagoPayload {
  const esEfectivo = tipoMetodo === 'efectivo';
  const esTransferencia = tipoMetodo === 'transferencia';
  const factura = datos.requiere_factura;

  return {
    venta_id: Number(datos.venta_id),
    metodo_pago_id: Number(datos.metodo_pago_id),
    monto: Number(datos.monto),
    efectivo_recibido: esEfectivo && datos.efectivo_recibido !== '' ? Number(datos.efectivo_recibido) : null,
    referencia_transferencia: esTransferencia ? textoONulo(datos.referencia_transferencia) : null,
    requiere_factura: factura,
    rfc: factura ? limpiarTexto(datos.rfc).toUpperCase() : null,
    razon_social: factura ? textoONulo(datos.razon_social) : null,
    uso_cfdi: factura ? textoONulo(datos.uso_cfdi) : null,
  };
}

/**
 * Pagos. Rutas PROVISIONALES en RUTAS_API.pagos (core/api/api.config.ts): no hay contrato.
 * Cuerpo JSON. Con `environment.usarMock` activo no llama al backend (listas vacías y operaciones simuladas).
 * Todavía NO está conectado a PagosComponent ni a sus modales.
 * Si exportar/ticket devuelven un archivo (blob) en lugar de JSON, se ajusta al recibir el contrato.
 */
@Injectable({ providedIn: 'root' })
export class PagosService {
  private readonly http = inject(HttpClient);
  private readonly rutas = RUTAS_API.pagos;

  listarPagos(): Observable<Pago[]> {
    if (environment.usarMock) return simulado<Pago[]>([]);

    return this.http.get<unknown>(urlApi(this.rutas.base), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<Pago>(datos, 'El servidor devolvió pagos inválidos.')),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  listarVentas(): Observable<VentaPago[]> {
    if (environment.usarMock) return simulado<VentaPago[]>([]);

    return this.http.get<unknown>(urlApi(this.rutas.ventas), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<VentaPago>(datos, 'El servidor devolvió ventas inválidas.')),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  listarMetodos(): Observable<MetodoPago[]> {
    if (environment.usarMock) return simulado<MetodoPago[]>([]);

    return this.http.get<unknown>(urlApi(this.rutas.metodos), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<MetodoPago>(datos, 'El servidor devolvió métodos de pago inválidos.')),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  registrarPago(datos: PagoFormulario, tipoMetodo: string): Observable<RespuestaOperacion> {
    return this.enviar(this.rutas.base, aPayloadPago(datos, tipoMetodo));
  }

  cerrarCaja(datos: CorteCajaPayload): Observable<RespuestaOperacion> {
    return this.enviar(this.rutas.corteCaja, datos);
  }

  exportar(datos: ExportacionPayload): Observable<RespuestaOperacion> {
    return this.enviar(this.rutas.exportar, datos);
  }

  imprimirTicket(datos: TicketPayload): Observable<RespuestaOperacion> {
    return this.enviar(this.rutas.ticket, datos);
  }

  facturar(datos: FacturaPayload): Observable<RespuestaOperacion> {
    return this.enviar(this.rutas.factura, datos);
  }

  private enviar(ruta: string, cuerpo: object): Observable<RespuestaOperacion> {
    if (environment.usarMock) return simulado(OPERACION_SIMULADA);

    return this.http.post<unknown>(urlApi(ruta), limpiarCuerpo(cuerpo), OPCIONES_HTTP_ESCRITURA).pipe(
      map((respuesta) => normalizarOperacion(respuesta)),
      catchError((error: unknown) => convertirError(error)),
    );
  }
}
