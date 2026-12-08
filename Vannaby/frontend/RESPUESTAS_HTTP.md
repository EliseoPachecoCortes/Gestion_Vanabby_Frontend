# Tratamiento de respuestas HTTP — Vannaby

Fecha: 28 de noviembre de 2026.

<!-- K.I.S.S: Keep on simple stupid -->

## Implementación

Se implementó un componente reutilizable para visualizar
las respuestas HTTP y un interceptor centralizado.

No se instalaron dependencias adicionales ni se modificaron
los contratos JSON, las validaciones o los endpoints existentes.

## Archivos

- src/app/core/api/http.interceptor.ts
- src/app/pages/http/http.page.ts
- src/app/pages/http/http.page.html
- src/app/pages/http/http.page.css
- src/app/app.config.ts
- src/app/app.routes.ts

## Recursos gráficos

- public/img/http/2xx.jpg
- public/img/http/4xx.gif
- public/img/http/5xx.jpg

Las ilustraciones corresponden al personaje Utane Uta.
Los recursos se almacenan localmente, sin depender de URLs externas.

## Códigos implementados

| Código | Descripción |
|--------|-------------|
| 200 | Solicitud exitosa |
| 201 | Recurso creado |
| 202 | Solicitud aceptada |
| 204 | Sin contenido |
| 400 | Solicitud incorrecta |
| 401 | No autenticado |
| 403 | Acceso prohibido |
| 404 | Recurso no encontrado |
| 405 | Método no permitido |
| 409 | Conflicto |
| 422 | Contenido no procesable |
| 500 | Error interno del servidor |
| 502 | Respuesta inválida |
| 503 | Servicio no disponible |
| 504 | Tiempo de espera agotado |

Los códigos no catalogados disponen de un mensaje genérico.

## Funcionamiento

El interceptor observa las respuestas de HttpClient.

Las respuestas 4xx y 5xx provocan una navegación automática
hacia la pantalla correspondiente, conservando el error original.

Las respuestas 2xx muestran su pantalla cuando la solicitud
activa expresamente MOSTRAR_EXITO_HTTP.

Para activarla, importar HttpContext y MOSTRAR_EXITO_HTTP
e incorporar a las opciones de la solicitud:

    context: new HttpContext()
        .set(MOSTRAR_EXITO_HTTP, true)

El código 0 no se transforma en un código HTTP ficticio.

## Visualización directa

Las pantallas también pueden consultarse mediante:

    /http/:codigo

Ejemplos:

    /http/200
    /http/404
    /http/500

Estas rutas permiten visualizar el componente, pero no
generan por sí mismas una respuesta HTTP con dicho código.

## Pruebas realizadas

Se utilizó un servidor HTTP temporal implementado en Python
para devolver los quince códigos contemplados.

Angular realizó las solicitudes mediante HttpClient.

Se verificaron los quince códigos en Network y se comprobó
la navegación hacia las pantallas de respuesta.

El componente temporal y su ruta fueron eliminados.

La compilación final de Angular fue exitosa.

## Pendientes

- Comprobar la integración con el backend Java.
- Determinar qué operaciones deben mostrar pantallas 2xx.
- Evaluar la navegación automática ante errores recuperables.
- Revisar solicitudes simultáneas con diferentes respuestas.
- Revisar errores de conexión y CORS.
- Verificar los permisos de redistribución de las ilustraciones.

Los módulos que utilizan datos simulados no generan
respuestas HTTP reales.

La ruta comodín de Angular conserva su redirección a Inicio.
