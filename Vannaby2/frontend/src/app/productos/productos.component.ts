import { inject as injectAuth } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProductoModalsComponent } from './components/producto-modals/producto-modals.component';
import {
  Categoria,
  Producto,
  categoriaId,
  categoriaNombre,
  datoInventario,
  mostrarMoneda,
  mostrarTexto,
} from './models/producto.model';
import { ProductosService } from './services/productos.service';

@Component({
  selector: 'app-productos',
  imports: [ProductoModalsComponent],
  templateUrl: './productos.component.html',
  styleUrl: './productos.component.css',
  host: { class: 'pagina-sistema pagina-productos' },
})
export class ProductosComponent implements OnInit {
  // K.I.S.S: Keep on simple stupid
  readonly auth = injectAuth(AuthService);

  private readonly productosService = inject(ProductosService);
  private readonly modales = viewChild.required(ProductoModalsComponent);
  private readonly productosPorPagina = 9;

  readonly productos = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly busqueda = signal('');
  readonly categoriaSeleccionada = signal('');
  readonly paginaActual = signal(1);
  readonly cargando = signal(true);
  readonly errorConsulta = signal('');

  readonly fechaActual = new Date();
  readonly fechaIso = this.formatearFechaIso(this.fechaActual);
  readonly fechaTexto = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(this.fechaActual);

  readonly productosFiltrados = computed(() => {
    const busqueda = this.normalizar(this.busqueda());
    const categoria = this.categoriaSeleccionada();
    return this.productos().filter((producto) => {
      const contenido = this.normalizar([producto.sku, producto.nombre, producto.descripcion].join(' '));
      return contenido.includes(busqueda) && (!categoria || categoriaId(producto) === categoria);
    });
  });
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.productosFiltrados().length / this.productosPorPagina)),
  );
  readonly productosVisibles = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.productosPorPagina;
    return this.productosFiltrados().slice(inicio, inicio + this.productosPorPagina);
  });
  readonly estadoTexto = computed(() => {
    if (this.errorConsulta()) return `No se pudo consultar el backend: ${this.errorConsulta()}`;
    if (this.cargando()) return 'Consultando productos...';
    return this.productos().length === 0
      ? 'No hay productos registrados.'
      : 'No se encontraron productos con esos filtros.';
  });

  ngOnInit(): void {
    this.cargarCatalogo();
  }

  cargarCatalogo(): void {
    this.cargando.set(true);
    this.errorConsulta.set('');
    forkJoin({
      categorias: this.productosService.listarCategorias(),
      productos: this.productosService.listarProductos(),
    }).subscribe({
      next: ({ categorias, productos }) => {
        this.categorias.set(categorias);
        this.productos.set(productos);
        this.ajustarPagina();
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.categorias.set([]);
        this.productos.set([]);
        this.errorConsulta.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  actualizarBusqueda(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    this.paginaActual.set(1);
  }

  actualizarCategoria(evento: Event): void {
    this.categoriaSeleccionada.set((evento.target as HTMLSelectElement).value);
    this.paginaActual.set(1);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.categoriaSeleccionada.set('');
    this.paginaActual.set(1);
  }

  paginaAnterior(): void {
    this.paginaActual.update((pagina) => Math.max(1, pagina - 1));
  }

  paginaSiguiente(): void {
    this.paginaActual.update((pagina) => Math.min(this.totalPaginas(), pagina + 1));
  }

  abrirRegistro(): void { this.modales().abrirRegistro(); }
  abrirDetalle(producto: Producto): void { this.modales().abrirDetalle(producto); }
  abrirEliminacion(producto: Producto): void { this.modales().abrirEliminacion(producto); }

  operacionCompletada(): void {
    this.paginaActual.set(1);
    this.cargarCatalogo();
  }

  texto(valor: unknown): string { return mostrarTexto(valor); }
  moneda(valor: unknown): string { return mostrarMoneda(valor); }
  categoria(producto: Producto): string { return categoriaNombre(producto, this.categorias()); }

  stock(producto: Producto, campo: 'stock_disponible' | 'stock_minimo'): string {
    const valor = datoInventario(producto, campo);
    return valor === null ? 'Sin registrar' : `${valor} u.`;
  }

  private normalizar(valor: unknown): string {
    return String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private ajustarPagina(): void {
    this.paginaActual.update((pagina) => Math.min(pagina, this.totalPaginas()));
  }

  private formatearFechaIso(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
}
