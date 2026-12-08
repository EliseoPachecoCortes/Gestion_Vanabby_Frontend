import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Envio, EstadoEnvio, textoEnvio } from '../../models/envio.model';

import { validarEstadoEnvioCampos } from '../../validaciones';
import { Errores } from '../../../core/utils/validaciones';
import { finalize } from 'rxjs';
import { EnviosService } from '../../services/envios.service';

interface FormularioEstado {
  estado: FormControl<EstadoEnvio>;
  notas: FormControl<string>;
}

@Component({
  selector: 'app-estado-envio-modal',
  imports: [ReactiveFormsModule],
  templateUrl: './estado-envio-modal.component.html',
  styleUrl: './estado-envio-modal.component.css',
})
export class EstadoEnvioModalComponent {
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly enviosService = inject(EnviosService);

  readonly actualizado = output<void>();
  readonly envio = signal<Envio | null>(null);
  readonly mensaje = signal('');
  readonly errores = signal<Errores>({});
  readonly jsonGenerado = signal('');
  readonly guardando = signal(false);
  readonly formulario = new FormGroup<FormularioEstado>({
    estado: new FormControl<EstadoEnvio>('', { nonNullable: true, validators: [Validators.required] }),
    notas: new FormControl('', { nonNullable: true }),
  });

  abrir(envio: Envio): void {
    this.envio.set(envio);
    this.jsonGenerado.set('');
    this.mensaje.set('');
    this.errores.set({});
    this.formulario.reset({ estado: '', notas: '' });
    const dialogo = this.dialogo().nativeElement;
    if (!dialogo.open) dialogo.showModal();
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  guardar(): void {
    if (this.guardando()) return;
    this.jsonGenerado.set('');

    const errores = validarEstadoEnvioCampos(
      this.envio()?.envio_id,
      this.formulario.getRawValue()
    );
    this.errores.set(errores);

    if (Object.keys(errores).length || this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensaje.set('Completa o corrige los campos señalados para continuar.');
      return;
    }

    const envio = this.envio();
    if (!envio) return;

    const datos = {
      envio_id: envio.envio_id,
      ...this.formulario.getRawValue(),
    };

    this.jsonGenerado.set(JSON.stringify(datos, null, 2));
    void registrarJsonCifrado('[Envios - Estado] JSON generado:', this.jsonGenerado());

    this.guardando.set(true);
    this.mensaje.set('');
    this.enviosService.cambiarEstado(envio.envio_id, this.formulario.getRawValue()).pipe(
      finalize(() => this.guardando.set(false)),
    ).subscribe({
      next: () => {
        this.cerrar();
        this.actualizado.emit();
      },
      error: (error: Error) => this.mensaje.set(error.message),
    });
  }

  revisarErrores(): void {
    if (!Object.keys(this.errores()).length) return;
    this.errores.set(validarEstadoEnvioCampos(this.envio()?.envio_id, this.formulario.getRawValue()));
    if (!Object.keys(this.errores()).length) this.mensaje.set('');
  }

  texto(valor: unknown): string {
    return textoEnvio(valor, '—');
  }
}
