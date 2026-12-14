// K.I.S.S: Keep on simple stupid

import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

interface EstadoHttp {
    titulo: string;
    mensaje: string;
}

const ESTADOS: Partial<Record<number, EstadoHttp>> = {
    200: {
        titulo: 'Solicitud exitosa',
        mensaje: 'Sorprendentemente, todo salió bien.'
    },
    201: {
        titulo: 'Recurso creado',
        mensaje: 'Ahora existe algo que antes no existía.'
    },
    202: {
        titulo: 'Solicitud aceptada',
        mensaje: 'Aceptado no significa terminado.'
    },
    204: {
        titulo: 'Sin contenido',
        mensaje: '¿Qué esperabas encontrar? Dice que no hay contenido.'
    },
    400: {
        titulo: 'Solicitud incorrecta',
        mensaje: 'El servidor no entendió lo que le pediste.'
    },
    401: {
        titulo: 'No autenticado',
        mensaje: 'Primero identifica quién eres.'
    },
    403: {
        titulo: 'Acceso prohibido',
        mensaje: 'Saber que existe no significa que puedas entrar.'
    },
    404: {
        titulo: 'Recurso no encontrado',
        mensaje: '¿Qué buscas aquí si ya sabes que no hay nada?'
    },
    405: {
        titulo: 'Método no permitido',
        mensaje: 'El recurso existe, pero no funciona de esa manera.'
    },
    409: {
        titulo: 'Conflicto',
        mensaje: 'Tenemos opiniones distintas sobre el estado del recurso.'
    },
    422: {
        titulo: 'Contenido no procesable',
        mensaje: 'Entendimos tu solicitud. Eso no significa que podamos procesarla.'
    },
    500: {
        titulo: 'Error interno del servidor',
        mensaje: 'Esta vez no fuiste tú. Fue el servidor.'
    },
    502: {
        titulo: 'Respuesta inválida',
        mensaje: 'Alguien respondió, pero no como debía.'
    },
    503: {
        titulo: 'Servicio no disponible',
        mensaje: 'El servicio no está disponible. Quizá tenga sus razones.'
    },
    504: {
        titulo: 'Tiempo de espera agotado',
        mensaje: 'Esperamos una respuesta. Seguimos esperando.'
    }
};

@Component({
    selector: 'app-http',
    imports: [RouterLink],
    templateUrl: './http.page.html',
    styleUrl: './http.page.css'
})
export class HttpPage {
    private readonly ruta = inject(ActivatedRoute);

    private readonly parametros = toSignal(
        this.ruta.paramMap,
        { initialValue: this.ruta.snapshot.paramMap }
    );

    readonly codigo = computed(() => {
        const valor = this.parametros().get('codigo') ?? '';

        return /^[1-5][0-9]{2}$/.test(valor)
            ? Number(valor)
            : null;
    });

    readonly familia = computed(() =>
        Math.floor((this.codigo() ?? 0) / 100)
    );

    readonly estado = computed<EstadoHttp>(() =>
        ESTADOS[this.codigo() ?? 0] ?? {
            titulo: 'Estado no catalogado',
            mensaje: 'No tenemos un mensaje específico para este código.'
        }
    );

    readonly imagen = computed(() => {
        switch (this.familia()) {
            case 2:
                return 'img/http/2xx.jpg';
            case 4:
                return 'img/http/4xx.gif';
            case 5:
                return 'img/http/5xx.jpg';
            default:
                return null;
        }
    });
}
