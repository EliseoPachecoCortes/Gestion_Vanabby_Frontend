import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  computed,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Carousel } from 'bootstrap';
import { AuthService } from '../../core/auth/auth.service';
import { BootstrapCssService } from '../../core/bootstrap-css.service';
import { FechaCortaPipe } from '../../core/fecha-actual.pipe';
import { ModuloRuta } from '../../core/models/auth.models';

interface TarjetaModulo {
  ruta: ModuloRuta;
  etiqueta: string;
  icono: string;
  clase: string;
}

const CATALOGO_MODULOS: readonly TarjetaModulo[] = [
  { ruta: 'clientes', etiqueta: 'Clientes', icono: 'bi-people', clase: 'modulo-clientes' },
  { ruta: 'productos', etiqueta: 'Productos', icono: 'bi-cake2', clase: 'modulo-productos' },
  { ruta: 'envios', etiqueta: 'Envíos', icono: 'bi-truck', clase: 'modulo-envios' },
  { ruta: 'pagos', etiqueta: 'Pagos', icono: 'bi-credit-card', clase: 'modulo-pagos' },
  { ruta: 'almacen', etiqueta: 'Almacén', icono: 'bi-box-seam', clase: 'modulo-almacen' },
  { ruta: 'compras', etiqueta: 'Compras', icono: 'bi-cart3', clase: 'modulo-compras' },
  { ruta: 'pedidos', etiqueta: 'Pedidos', icono: 'bi-clipboard-check', clase: 'modulo-pedidos' },
  { ruta: 'monitoreo', etiqueta: 'Monitoreo', icono: 'bi-bar-chart-line', clase: 'modulo-monitoreo' },
];

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, FechaCortaPipe],
  templateUrl: './inicio.page.html',
  styleUrl: './inicio.page.css',
  encapsulation: ViewEncapsulation.None,
})
export class InicioPage implements OnInit, AfterViewInit, OnDestroy {
  private bs = inject(BootstrapCssService);
  readonly auth = inject(AuthService);

  @ViewChild('carrusel') carruselEl?: ElementRef<HTMLElement>;

  private carrusel?: Carousel;

  hoy = new Date();

  readonly paginasModulos = computed<TarjetaModulo[][]>(() => {
    const permitidos = new Set(this.auth.modulosPermitidos());
    const visibles = CATALOGO_MODULOS.filter((m) => permitidos.has(m.ruta));
    const grupos: TarjetaModulo[][] = [];
    for (let i = 0; i < visibles.length; i += 4) {
      grupos.push(visibles.slice(i, i + 4));
    }
    return grupos;
  });

  ngOnInit(): void {
    this.bs.enable();
  }

  ngAfterViewInit(): void {
    if (this.carruselEl && this.paginasModulos().length > 1) {
      this.carrusel = new Carousel(this.carruselEl.nativeElement, { interval: false, touch: true });
    }
  }

  ngOnDestroy(): void {
    this.carrusel?.dispose();
    this.bs.disable();
  }

  prev(): void {
    this.carrusel?.prev();
  }

  next(): void {
    this.carrusel?.next();
  }

  cerrarSesion(e: Event): void {
    e.preventDefault();
    this.auth.cerrarSesion();
  }
}
