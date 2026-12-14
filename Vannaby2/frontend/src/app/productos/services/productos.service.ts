import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, from, map, switchMap } from 'rxjs';
import { OPCIONES_HTTP, OPCIONES_HTTP_ESCRITURA, RUTAS_API, urlApi } from '../../core/api/api.config';
import {
  RespuestaOperacion,
  convertirError,
  extraerLista,
  limpiarCuerpo,
  normalizarOperacion,
} from '../../core/api/respuesta';
import { Categoria, Identificador, Producto } from '../models/producto.model';

/**
 * Productos y categorías. Las rutas salen de RUTAS_API.productos (core/api/api.config.ts).
 * Alta y edición se envían al backend mediante JSON.
 */
@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly rutas = RUTAS_API.productos;

  listarProductos(): Observable<Producto[]> {
    return this.http.get<unknown>(urlApi(this.rutas.base), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<Producto & {
        productoId?: Identificador;
        categoriaId?: Identificador | null;
        nombreCategoria?: string | null;
        tiempoPreparacionMin?: number | null;
        creadoEn?: string | null;
        invProductoId?: Identificador | null;
        stockDisponible?: string | number | null;
        stockMinimo?: string | number | null;
        actualizadoEn?: string | null;
      }>(datos, 'El servidor devolvió un catálogo inválido.').map(p => ({
        ...p,
        producto_id: p.productoId ?? p.producto_id,
        categoria_id: p.categoriaId ?? p.categoria_id,
        nombre_categoria: p.nombreCategoria ?? p.nombre_categoria,
        tiempo_preparacion_min: p.tiempoPreparacionMin ?? p.tiempo_preparacion_min,
        creado_en: p.creadoEn ?? p.creado_en,
        inv_producto_id: p.invProductoId ?? p.inv_producto_id,
        stock_disponible: p.stockDisponible ?? p.stock_disponible,
        stock_minimo: p.stockMinimo ?? p.stock_minimo,
        actualizado_en: p.actualizadoEn ?? p.actualizado_en,
        imagen: p.imagen?.startsWith('/api/productos/imagenes/')
          ? urlApi(p.imagen.slice('/api'.length))
          : p.imagen,
      }))),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  listarCategorias(): Observable<Categoria[]> {
    return this.http.get<unknown>(urlApi(this.rutas.categorias), OPCIONES_HTTP).pipe(
      map((datos) => extraerLista<Categoria & {
        categoriaId?: Identificador;
        nombreCategoria?: string;
      }>(datos, 'El servidor devolvió categorías inválidas.').map(c => ({
        ...c,
        categoria_id: c.categoriaId ?? c.categoria_id,
        nombre_categoria: c.nombreCategoria ?? c.nombre_categoria,
      }))),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  // K.I.S.S: Keep on simple stupid
  guardar(datos: FormData, productoId?: Identificador, imagenActual: string | null = null): Observable<RespuestaOperacion> {
    return defer(() => {
      void imagenActual;
      const texto = (campo: string): string => String(datos.get(campo) ?? '').trim();
      const numero = (campo: string): number | null => {
        const valor = texto(campo);
        if (!valor) return null;
        const resultado = Number(valor);
        if (!Number.isFinite(resultado)) throw new Error(`Valor numerico invalido: ${campo}`);
        return resultado;
      };

      const cuerpo: Record<string, string | number | null> = {
        sku: texto('sku'),
        nombre: texto('nombre'),
        descripcion: texto('descripcion'),
        categoriaId: numero('categoria_id'),
        precio: numero('precio'),
        tiempoPreparacionMin: numero('tiempo_preparacion_min'),
        stockDisponible: numero('stock_disponible'),
        stockMinimo: numero('stock_minimo'),
      };
      const imagen = datos.get('imagen');

      const enviar = (imagenBase64?: string): Observable<RespuestaOperacion> => {
        if (imagenBase64 !== undefined) cuerpo['imagenBase64'] = imagenBase64;
        const json = limpiarCuerpo(cuerpo);
        const peticion = productoId !== undefined
          ? this.http.put<unknown>(
              urlApi(this.rutas.porId(productoId)), json, OPCIONES_HTTP_ESCRITURA)
          : this.http.post<unknown>(
              urlApi(this.rutas.base), json, OPCIONES_HTTP_ESCRITURA);
        return peticion.pipe(map(respuesta => normalizarOperacion(respuesta)));
      };

      const operacion = imagen instanceof File && imagen.size > 0
        ? from(this.leerComoDataUrl(imagen)).pipe(switchMap(dataUrl => enviar(dataUrl)))
        : enviar();
      return operacion.pipe(catchError((error: unknown) => convertirError(error)));
    });
  }

  eliminar(productoId: Identificador): Observable<RespuestaOperacion> {
    return this.http.delete<unknown>(urlApi(this.rutas.porId(productoId)), OPCIONES_HTTP_ESCRITURA).pipe(
      map((respuesta) => normalizarOperacion(respuesta)),
      catchError((error: unknown) => convertirError(error)),
    );
  }

  private leerComoDataUrl(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => typeof lector.result === 'string'
        ? resolve(lector.result)
        : reject(new Error('No se pudo leer la imagen seleccionada.'));
      lector.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      lector.readAsDataURL(archivo);
    });
  }
}
