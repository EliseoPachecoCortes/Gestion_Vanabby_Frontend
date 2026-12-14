import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { validarInsumoCampos } from '../validaciones';
import { AlmacenService } from '../almacen.service';
import { Errores, validarIdentificador } from '../../../core/utils/validaciones';
import { Insumo, InsumoForm, UnidadMedida } from '../../../core/models/almacen.models';

/** Formulario compartido de alta/edición. Se crea al abrirse, así que su estado siempre parte limpio. */
@Component({
  selector: 'app-insumo-form',
  imports: [FormsModule],
  templateUrl: './insumo-form.component.html',
})
export class InsumoFormComponent implements OnInit {
  private readonly almacen = inject(AlmacenService);

  insumo = input<Insumo | null>(null);
  unidades = input.required<UnidadMedida[]>();
  categorias = input.required<string[]>();
  guardando = input(false);
  guardado = output<InsumoForm>();
  cancelar = output<void>();

  editando = computed(() => !!this.insumo());
  f: InsumoForm = { nombre: '', categoria: '', unidadId: null, cantidad: null, minimo: null, costo: null, caducidad: '' };

  error = signal<string>('');
  errores = signal<Errores>({});

  ngOnInit() {
    const i = this.insumo();
    if (i) this.f = { nombre: i.nombre, categoria: i.categoria, unidadId: i.unidadId, cantidad: i.existencia, minimo: i.minimo, costo: i.costo, caducidad: i.caducidad ?? '' };
  }

  guardar() {
    if (this.guardando()) return;

    const errores = this.validarCampos();
    this.errores.set(errores);

    if (Object.keys(errores).length) return;

    const insumo = this.insumo();

    if (insumo && !validarIdentificador(insumo.id)) {
      this.error.set('El identificador del insumo no es válido.');
      return;
    }

    this.error.set('');
    void registrarJsonCifrado('[ALMACEN] JSON:', this.f);
    this.guardado.emit({ ...this.f });
  }

  revisarErrores() {
    if (Object.keys(this.errores()).length) this.errores.set(this.validarCampos());
  }

  private validarCampos(): Errores {
    return validarInsumoCampos(
      this.f,
      this.categorias(),
      this.unidades(),
      this.almacen.insumos(),
      this.insumo()?.id
    );
  }
}
