import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Proveedor, ProveedorForm } from '../../../core/models/compras.models';
import { VbModalComponent } from '../../../shared/ui/vb-modal.component';

import { validarProveedorCampos } from '../validaciones';
import { ComprasService } from '../compras.service';
import { validarIdentificador } from '../../../core/utils/validaciones';

const VACIO = (): ProveedorForm => ({
  nombre: '', contacto: '', telefono: '', correo: '', notas: '', calle: '', numExt: '', numInt: '', colonia: '', municipio: '', estado: '', cp: '',
});

@Component({
  selector: 'app-proveedor-form-modal',
  standalone: true,
  imports: [FormsModule, VbModalComponent],
  templateUrl: './proveedor-form-modal.component.html',
})
export class ProveedorFormModalComponent implements OnInit {
  private readonly compras = inject(ComprasService);

  proveedor = input<Proveedor | null>(null);
  guardado = output<ProveedorForm>();
  cerrar = output<void>();

  f: ProveedorForm = VACIO();
  errores = signal<Record<string, string>>({});

  ngOnInit() {
    const { id, ...resto } = this.proveedor() ?? { id: 0, ...VACIO() };
    void id;
    this.f = { ...resto };
  }

  /** Nombre, teléfono y correo tienen su <span> de error; el resto se agrupa en el mensaje general. */
  private repartirErrores(todos: Record<string, string>): Record<string, string> {
    const conCampo = ['nombre', 'contacto', 'telefono', 'correo', 'calle', 'colonia', 'numExt', 'numInt', 'municipio', 'estado', 'cp', 'notas'];
    const resultado: Record<string, string> = {};
    const generales: string[] = [];

    for (const [campo, mensaje] of Object.entries(todos)) {
      if (conCampo.includes(campo)) {
        resultado[campo] = mensaje;
      } else {
        generales.push(mensaje);
      }
    }

    if (generales.length) {
      resultado['general'] = generales.join(' ');
    }

    return resultado;
  }

  guardar() {
    const todos = validarProveedorCampos(this.f, this.compras.proveedores(), this.proveedor()?.id);

    if (Object.keys(todos).length) {
      this.errores.set(this.repartirErrores(todos));
      return;
    }

    const actual = this.proveedor();

    if (actual && !validarIdentificador(actual.id)) {
      this.errores.set({ general: 'El identificador del proveedor no es válido.' });
      return;
    }

    this.errores.set({});
    const f = this.f;
    const payload: ProveedorForm = {
      ...f, nombre: f.nombre.trim(), telefono: f.telefono.replace(/\s/g, ''), correo: f.correo.trim(), contacto: f.contacto.trim(),
      notas: f.notas.trim(), calle: f.calle.trim(), numExt: f.numExt.trim(), numInt: f.numInt.trim(), colonia: f.colonia.trim(),
      municipio: f.municipio.trim(), estado: f.estado.trim(), cp: f.cp.trim(),
    };
    void registrarJsonCifrado('[COMPRAS] JSON:', payload);
    this.guardado.emit(payload);
  }

  revisarErrores() {
    if (!Object.keys(this.errores()).length) return;
    const todos = validarProveedorCampos(this.f, this.compras.proveedores(), this.proveedor()?.id);
    this.errores.set(this.repartirErrores(todos));
  }
}
