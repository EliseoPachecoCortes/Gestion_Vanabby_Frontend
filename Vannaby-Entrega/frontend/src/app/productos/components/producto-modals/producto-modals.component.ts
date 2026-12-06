import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import {
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { validarImagenProducto, validarProductoCampos } from '../../validaciones';
import { primerError, validarIdentificador } from '../../../core/utils/validaciones';
import {
  Categoria,
  Producto,
  categoriaId,
  categoriaNombre,
  datoInventario,
  mostrarMoneda,
  mostrarTexto,
} from '../../models/producto.model';
import { ProductosService } from '../../services/productos.service';

interface ProductoFormulario {
  sku: FormControl<string>;
  nombre: FormControl<string>;
  descripcion: FormControl<string>;
  categoria_id: FormControl<string>;
  precio: FormControl<string | number>;
  tiempo_preparacion_min: FormControl<string | number>;
  stock_disponible: FormControl<string | number>;
  stock_minimo: FormControl<string | number>;
}

@Component({
  selector: 'app-producto-modals',
  imports: [ReactiveFormsModule],
  templateUrl: './producto-modals.component.html',
  styleUrl: './producto-modals.component.css',
})
export class ProductoModalsComponent implements OnDestroy {
  private readonly productosService = inject(ProductosService);
  private readonly formularioDialogo = viewChild.required<ElementRef<HTMLDialogElement>>('formularioDialogo');
  private readonly detalleDialogo = viewChild.required<ElementRef<HTMLDialogElement>>('detalleDialogo');
  private readonly eliminarDialogo = viewChild.required<ElementRef<HTMLDialogElement>>('eliminarDialogo');
  private readonly imagenRegistro = viewChild.required<ElementRef<HTMLInputElement>>('imagenRegistro');
  private readonly imagenEdicion = viewChild.required<ElementRef<HTMLInputElement>>('imagenEdicion');
  private urlVistaPrevia: string | null = null;

  readonly categorias = input.required<Categoria[]>();
  readonly actualizado = output<void>();
  readonly producto = signal<Producto | null>(null);
  readonly modoEdicion = signal(false);
  readonly mensajeFormulario = signal('');
  readonly mensajeEliminacion = signal('');
  readonly enviando = signal(false);
  readonly eliminando = signal(false);
  readonly imagenActual = signal('');
  readonly jsonGenerado = signal('');

  readonly formulario = new FormGroup<ProductoFormulario>({
    sku: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    descripcion: new FormControl('', { nonNullable: true }),
    categoria_id: new FormControl('', { nonNullable: true }),
    precio: new FormControl<string | number>('', { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
    tiempo_preparacion_min: new FormControl<string | number>('', { nonNullable: true, validators: [Validators.min(0)] }),
    stock_disponible: new FormControl<string | number>(0, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
    stock_minimo: new FormControl<string | number>(0, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
  });

  abrirRegistro(): void {
    this.jsonGenerado.set('');
    this.producto.set(null);
    this.modoEdicion.set(false);
    this.mensajeFormulario.set('');
    this.liberarVistaPrevia();
    this.formulario.reset({
      sku: '',
      nombre: '',
      descripcion: '',
      categoria_id: '',
      precio: '',
      tiempo_preparacion_min: '',
      stock_disponible: 0,
      stock_minimo: 0,
    });
    this.limpiarArchivos();
    this.mostrar(this.formularioDialogo().nativeElement);
  }

  abrirDetalle(producto: Producto): void {
    this.producto.set(producto);
    this.jsonGenerado.set(JSON.stringify(producto, null, 2));
    void registrarJsonCifrado('[Productos - Detalle] JSON generado:', this.jsonGenerado());
    this.mostrar(this.detalleDialogo().nativeElement);
  }

  abrirEdicion(producto: Producto): void {
    this.jsonGenerado.set('');
    this.producto.set(producto);
    this.modoEdicion.set(true);
    this.mensajeFormulario.set('');
    this.liberarVistaPrevia();
    this.imagenActual.set(producto.imagen ?? '');
    this.formulario.reset({
      sku: producto.sku ?? '',
      nombre: producto.nombre ?? '',
      descripcion: producto.descripcion ?? '',
      categoria_id: categoriaId(producto),
      precio: producto.precio ?? '',
      tiempo_preparacion_min: producto.tiempo_preparacion_min ?? '',
      stock_disponible: (datoInventario(producto, 'stock_disponible') as string | number | null) ?? 0,
      stock_minimo: (datoInventario(producto, 'stock_minimo') as string | number | null) ?? 0,
    });
    this.limpiarArchivos();
    this.mostrar(this.formularioDialogo().nativeElement);
  }

  abrirEliminacion(producto: Producto): void {
    this.jsonGenerado.set('');
    this.producto.set(producto);
    this.mensajeEliminacion.set('');
    this.mostrar(this.eliminarDialogo().nativeElement);
  }

  editarDesdeDetalle(): void {
    const producto = this.producto();
    if (!producto) return;
    this.detalleDialogo().nativeElement.close();
    this.abrirEdicion(producto);
  }

  eliminarDesdeEdicion(): void {
    const producto = this.producto();
    if (!producto) return;
    this.cerrarFormulario();
    this.abrirEliminacion(producto);
  }

  cerrarFormulario(): void {
    this.formularioDialogo().nativeElement.close();
    this.liberarVistaPrevia();
  }

  cerrarDetalle(): void {
    this.detalleDialogo().nativeElement.close();
  }

  cerrarEliminacion(): void {
    this.eliminarDialogo().nativeElement.close();
  }

  limpiarFormulario(): void {
    this.abrirRegistro();
  }

  async seleccionarImagen(evento: Event, esEdicion: boolean): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    const error = await validarImagenProducto(archivo);

    if (entrada.files?.[0] !== archivo) return;

    if (error) {
      this.mensajeFormulario.set(error);
      entrada.value = '';
      return;
    }

    this.mensajeFormulario.set('');
    if (!esEdicion || !archivo) return;

    this.liberarVistaPrevia();
    this.urlVistaPrevia = URL.createObjectURL(archivo);
    this.imagenActual.set(this.urlVistaPrevia);
  }

  generarJson(archivo?: File): void {
    const producto = this.producto();
    const esEdicion = this.modoEdicion();

    const datos = {
      ...this.formulario.getRawValue(),
      imagen: archivo ? {
        nombre: archivo.name,
        tipo: archivo.type,
        tamano_bytes: archivo.size,
      } : null,
      ...(esEdicion && producto ? {
        producto_id: producto.producto_id,
        inv_producto_id: datoInventario(producto, 'inv_producto_id') ?? null,
      } : {}),
    };

    this.jsonGenerado.set(JSON.stringify(datos, null, 2));
  }

  async guardar(): Promise<void> {
    if (this.enviando()) return;

    this.jsonGenerado.set('');

    const errores = validarProductoCampos(this.formulario.getRawValue());

    if (errores['categoria_id'] && this.categorias().length === 0) {
      errores['categoria_id'] = 'No hay categorías disponibles para seleccionar.';
    }

    const error = primerError(errores);

    if (error || this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajeFormulario.set(error || 'Revisa los campos obligatorios y sus valores.');
      return;
    }

    const categoria = this.formulario.controls.categoria_id.value;

    if (categoria && !this.categorias().some(
      c => String(c.categoria_id) === String(categoria)
    )) {
      this.mensajeFormulario.set('La categoría seleccionada no existe.');
      return;
    }

    const actual = this.producto();

    if (this.modoEdicion()) {
      if (!actual || !validarIdentificador(actual.producto_id)) {
        this.mensajeFormulario.set('El identificador del producto no es válido.');
        return;
      }

      const inventarioId = datoInventario(actual, 'inv_producto_id');

      if (inventarioId != null && !validarIdentificador(inventarioId)) {
        this.mensajeFormulario.set('El identificador del inventario no es válido.');
        return;
      }
    }

    const producto = this.producto();
    const esEdicion = this.modoEdicion();
    const entradaImagen = esEdicion ? this.imagenEdicion().nativeElement : this.imagenRegistro().nativeElement;

    const archivo = entradaImagen.files?.[0];
    this.enviando.set(true);
    const errorImagen = await validarImagenProducto(archivo);

    if (errorImagen) {
      this.enviando.set(false);
      this.mensajeFormulario.set(errorImagen);
      return;
    }

    this.generarJson(archivo);
    void registrarJsonCifrado('[Productos] JSON generado:', this.jsonGenerado());

    const datos = new FormData();
    for (const [campo, valor] of Object.entries(this.formulario.getRawValue())) {
      datos.append(campo, String(valor ?? ''));
    }
    if (archivo) datos.append('imagen', archivo);

    if (esEdicion && producto) {
      datos.append('producto_id', String(producto.producto_id));
      const inventarioId = datoInventario(producto, 'inv_producto_id');
      datos.append('inv_producto_id', inventarioId == null ? '' : String(inventarioId));
    }

    this.mensajeFormulario.set('');
    this.productosService.guardar(datos, esEdicion ? producto?.producto_id : undefined, producto?.imagen ?? null).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => {
        this.cerrarFormulario();
        this.actualizado.emit();
      },
      error: (error: Error) => this.mensajeFormulario.set(error.message),
    });
  }

  confirmarEliminacion(): void {
    const producto = this.producto();
    if (!producto || this.eliminando()) return;

    if (!validarIdentificador(producto.producto_id)) {
      this.jsonGenerado.set('');
      this.mensajeEliminacion.set('El identificador del producto no es válido.');
      return;
    }

    this.jsonGenerado.set(JSON.stringify({
      producto_id: producto.producto_id
    }, null, 2));

    void registrarJsonCifrado('[Productos - Eliminacion] JSON generado:', this.jsonGenerado());

    this.eliminando.set(true);
    this.mensajeEliminacion.set('');
    this.productosService.eliminar(producto.producto_id).pipe(
      finalize(() => this.eliminando.set(false)),
    ).subscribe({
      next: () => {
        this.cerrarEliminacion();
        this.producto.set(null);
        this.actualizado.emit();
      },
      error: (error: Error) => this.mensajeEliminacion.set(error.message),
    });
  }

  texto(valor: unknown): string { return mostrarTexto(valor); }
  moneda(valor: unknown): string { return mostrarMoneda(valor); }
  categoria(producto: Producto): string { return categoriaNombre(producto, this.categorias()); }
  inventario(producto: Producto, campo: 'stock_disponible' | 'stock_minimo' | 'actualizado_en'): unknown {
    return datoInventario(producto, campo);
  }

  ngOnDestroy(): void {
    this.liberarVistaPrevia();
  }

  private mostrar(dialogo: HTMLDialogElement): void {
    if (!dialogo.open) dialogo.showModal();
  }

  private limpiarArchivos(): void {
    this.imagenRegistro().nativeElement.value = '';
    this.imagenEdicion().nativeElement.value = '';
  }

  private liberarVistaPrevia(): void {
    if (this.urlVistaPrevia) {
      URL.revokeObjectURL(this.urlVistaPrevia);
      this.urlVistaPrevia = null;
    }
  }
}
