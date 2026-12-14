/* K.I.S.S */
const ESTADOS = {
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

const parametros = new URLSearchParams(location.search);
const valor = parametros.get("codigo") || "";
const codigo = /^[1-5][0-9]{2}$/.test(valor) ? Number(valor) : null;

const estado = ESTADOS[codigo] || {
    titulo: "Estado no catalogado",
    mensaje: "No tenemos un mensaje específico para este código."
};

document.getElementById("http-codigo").textContent = codigo ?? "—";
document.getElementById("http-titulo").textContent = estado.titulo;
document.getElementById("http-mensaje").textContent = estado.mensaje;
document.title = `${codigo ?? "HTTP"} - ${estado.titulo} | Vannaby`;

const imagen = {
    2: "2xx.jpg",
    4: "4xx.gif",
    5: "5xx.jpg"
}[Math.floor((codigo ?? 0) / 100)];

if (imagen) {
    document.getElementById("http-recurso").src = "../img/http/" + imagen;
    document.getElementById("http-imagen").hidden = false;
}
