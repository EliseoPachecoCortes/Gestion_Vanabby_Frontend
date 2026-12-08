import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { RUTAS_API } from '../../core/api/api.config';
import { ApiService } from '../../core/api/api.service';
import { ingredientesMock, unidadesMock } from '../../core/mock/almacen.mock';
import { CATEGORIAS_INSUMO, IngredienteApi, Insumo, InsumoForm, UnidadMedida, UnidadMedidaApi } from '../../core/models/almacen.models';
import { DIAS_POR_CADUCAR, calcularEstado } from '../../core/utils/inventario';
import { diasPara } from '../../core/utils/fechas';

export function aInsumo(r: IngredienteApi, unidadSimbolo: string): Insumo {
  const existencia = Number(r.existencia ?? 0);
  const minimo = Number(r.stockMinimo ?? 0);
  const dias = r.proximaCaducidad ? diasPara(r.proximaCaducidad) : null;
  return {
    id: r.ingredienteId, nombre: r.nombre, categoria: r.categoria ?? 'Otros',
    unidadId: r.unidadMedidaId, unidad: unidadSimbolo,
    existencia, minimo, costo: Number(r.costoPorUnidad ?? 0),
    caducidad: r.proximaCaducidad?.slice(0, 10) ?? null,
    estado: calcularEstado(existencia, minimo),
    caducado: dias !== null && dias < 0,
    porCaducar: dias !== null && dias >= 0 && dias <= DIAS_POR_CADUCAR,
  };
}

/** Datos de ingredientes y existencias. También lo consume Compras (catálogo y recepción). */
@Injectable({ providedIn: 'root' })
export class AlmacenService {
  private api = inject(ApiService);

  readonly categorias = CATEGORIAS_INSUMO;
  readonly insumos = signal<Insumo[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);
  readonly cargando = signal(false);

  readonly resumen = computed(() => {
    const l = this.insumos();
    return {
      total: l.length,
      bajo: l.filter((i) => i.estado !== 'Disponible').length,
      porCaducar: l.filter((i) => i.porCaducar || i.caducado).length,
    };
  });

  /** GET /api/produccion/ingredientes (+ GET /api/catalogos/unidades-medida la primera vez). */
  cargar(): void {
    this.cargando.set(true);
    this.api.get<IngredienteApi[]>(RUTAS_API.almacen.ingredientes, () => ingredientesMock.map((r) => ({ ...r })))
      .subscribe({
        next: (l) => {
          const uMap = new Map(this.unidades().map((u) => [u.id, u.simbolo]));
          this.insumos.set(l.map((r) => aInsumo(r, uMap.get(r.unidadMedidaId) ?? '')));
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false),
      });
    if (!this.unidades().length) {
      this.api.get<UnidadMedidaApi[]>(RUTAS_API.almacen.unidades, () => unidadesMock)
        .subscribe((l) => this.unidades.set(l.map((u) => ({ id: u.unidadMedidaId, simbolo: u.simbolo, descripcion: u.descripcion ?? '' }))));
    }
  }

  /** POST /api/produccion/ingredientes. `cantidad`/`minimo`/`categoria` se envían igual aunque el backend aún no los guarde. */
  crear(f: InsumoForm): Observable<Insumo> {
    const cuerpo = this.aCuerpo(f);
    void registrarJsonCifrado('[ALMACEN] JSON:', cuerpo);
    return this.api.post<IngredienteApi>(RUTAS_API.almacen.ingredientes, cuerpo, () => this.aFilaMock(Date.now(), f)).pipe(
      map((r) => aInsumo(r, this.unidades().find((u) => u.id === r.unidadMedidaId)?.simbolo ?? '')),
      tap((i) => this.insumos.update((l) => [...l, i])),
    );
  }

  /** PUT /api/produccion/ingredientes/:id — el backend aún no expone este endpoint; en mock se devuelve el registro actualizado. */
  actualizar(id: number, f: InsumoForm): Observable<Insumo> {
    const cuerpo = this.aCuerpo(f);
    void registrarJsonCifrado('[ALMACEN] JSON:', { id, ...cuerpo });
    return this.api.put<IngredienteApi>(RUTAS_API.almacen.ingrediente(id), cuerpo, () => this.aFilaMock(id, f)).pipe(
      map((r) => aInsumo(r, this.unidades().find((u) => u.id === r.unidadMedidaId)?.simbolo ?? '')),
      tap((n) => this.insumos.update((l) => l.map((x) => (x.id === id ? n : x)))),
    );
  }

  /** DELETE /api/produccion/ingredientes/:id — ídem: el backend aún no lo tiene implementado. */
  eliminar(id: number): Observable<unknown> {
    void registrarJsonCifrado('[ALMACEN] JSON:', { id });
    return this.api.delete(RUTAS_API.almacen.ingrediente(id), () => null).pipe(
      tap(() => this.insumos.update((l) => l.filter((x) => x.id !== id))),
    );
  }

  private aCuerpo(f: InsumoForm) {
    return {
      nombre: f.nombre?.trim() ?? '', categoria: f.categoria ?? '', unidadMedidaId: f.unidadId,
      costoPorUnidad: f.costo ?? 0, stockMinimo: f.minimo ?? 0, existencia: f.cantidad ?? 0,
      proximaCaducidad: f.caducidad || null,
    };
  }
  private aFilaMock(id: number, f: InsumoForm): IngredienteApi {
    return {
      ingredienteId: id, nombre: f.nombre?.trim() ?? '', categoria: f.categoria ?? '', unidadMedidaId: f.unidadId ?? 1,
      costoPorUnidad: f.costo ?? 0, stockMinimo: f.minimo ?? 0, existencia: f.cantidad ?? 0, proximaCaducidad: f.caducidad || null,
    };
  }
}
