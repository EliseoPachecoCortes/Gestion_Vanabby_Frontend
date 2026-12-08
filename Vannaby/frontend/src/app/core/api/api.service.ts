import { registrarJsonCifrado } from '../utils/cifrado';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OPCIONES_HTTP_ESCRITURA, urlApi } from './api.config';
import { desenvolver, limpiarCuerpo } from './respuesta';

type Params = Record<string, string | number | boolean | undefined | null>;


@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  readonly usaMock = environment.usarMock;

  private params(p?: Params): HttpParams {
    let hp = new HttpParams();
    for (const [k, v] of Object.entries(p ?? {})) if (v !== undefined && v !== null && v !== '') hp = hp.set(k, String(v));
    return hp;
  }

  get<T>(ruta: string, mock: () => T, params?: Params): Observable<T> {
    void registrarJsonCifrado('[GET]', { ruta: urlApi(ruta), datos: params ?? {} });
    return this.usaMock
      ? defer(() => of(mock()))
      : this.http.get<unknown>(urlApi(ruta), { params: this.params(params) }).pipe(map((r) => desenvolver<T>(r)));
  }

  post<T>(ruta: string, cuerpo: unknown, mock: () => T): Observable<T> {
    void registrarJsonCifrado('[POST]', { ruta: urlApi(ruta), datos: cuerpo });
    return this.usaMock
      ? defer(() => of(mock()))
      : this.http.post<unknown>(urlApi(ruta), limpiarCuerpo(cuerpo), OPCIONES_HTTP_ESCRITURA).pipe(map((r) => desenvolver<T>(r)));
  }

  put<T>(ruta: string, cuerpo: unknown, mock: () => T): Observable<T> {
    void registrarJsonCifrado('[PUT]', { ruta: urlApi(ruta), datos: cuerpo });
    return this.usaMock
      ? defer(() => of(mock()))
      : this.http.put<unknown>(urlApi(ruta), limpiarCuerpo(cuerpo), OPCIONES_HTTP_ESCRITURA).pipe(map((r) => desenvolver<T>(r)));
  }

  patch<T>(ruta: string, cuerpo: unknown, mock: () => T): Observable<T> {
    void registrarJsonCifrado('[PATCH]', { ruta: urlApi(ruta), datos: cuerpo });
    return this.usaMock
      ? defer(() => of(mock()))
      : this.http.patch<unknown>(urlApi(ruta), limpiarCuerpo(cuerpo), OPCIONES_HTTP_ESCRITURA).pipe(map((r) => desenvolver<T>(r)));
  }

  delete<T>(ruta: string, mock: () => T): Observable<T> {
    void registrarJsonCifrado('[DELETE]', { ruta: urlApi(ruta) });
    return this.usaMock
      ? defer(() => of(mock()))
      : this.http.delete<unknown>(urlApi(ruta), OPCIONES_HTTP_ESCRITURA).pipe(map((r) => desenvolver<T>(r)));
  }
}
