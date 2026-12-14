# Cifrado de registros del Frontend — Vannaby

Fecha: 28 de noviembre de 2026.

<!-- K.I.S.S: Keep on simple stupid -->

## Implementación

Se incorporó un mecanismo de cifrado para reducir la exposición
directa de información en los registros de consola del navegador.

Se utiliza Web Crypto API, disponible de manera nativa en
el navegador, sin instalar dependencias adicionales.

## Archivo principal

    src/app/core/utils/cifrado.ts

## Algoritmo

- AES-GCM de 256 bits.
- Vector de inicialización aleatorio de 96 bits.
- Clave criptográfica generada aleatoriamente.
- Clave no exportable y mantenida en memoria.
- Representación del contenido cifrado mediante Base64.

## Funciones

### Hatsune

Recibe los datos, los serializa como JSON y cifra su contenido.

    const cifrado = await Hatsune(datos);

Devuelve un objeto con dos propiedades:

- iv: vector de inicialización.
- contenido: contenido cifrado.

### Miku

Recibe el contenido cifrado y recupera los datos originales.

    const original = await Miku(cifrado);

### registrarJsonCifrado

Función auxiliar encargada de registrar los datos cifrados
en la consola sin alterar las operaciones originales.

    void registrarJsonCifrado('Operacion', datos);

Si ocurre un error durante el cifrado, no se imprimen
los datos originales como alternativa.

## Alcance

Se adaptaron 43 registros JSON y un registro DELETE,
distribuidos en los ocho módulos administrativos y
el servicio HTTP compartido.

También se eliminó la impresión redundante de las
notificaciones de VanabbyService en la consola.

Las notificaciones gráficas conservan su funcionamiento.

## Compatibilidad con el backend

No se modificaron los contratos JSON, endpoints,
formularios, modelos ni validaciones existentes.

HttpClient continúa enviando los datos originales.

El responsable de conectar los endpoints no necesita
utilizar Hatsune o Miku para realizar solicitudes HTTP.

## Pruebas realizadas

Mediante Node:

- Cifrado de un objeto JSON.
- Descifrado y recuperación de sus datos originales.
- Generación de distintos contenidos cifrados para
  una misma entrada.

Mediante Angular y Brave:

- Registro de insumos en el módulo Almacén.
- Comprobación visual de los registros cifrados.
- Conservación del funcionamiento del módulo con mocks.

La compilación final de Angular fue exitosa.

## Limitaciones

Este mecanismo reduce la exposición casual de datos
en los registros de consola.

No cifra el contenido de las solicitudes HTTP visibles
en Network ni impide la inspección del código y la
memoria del navegador.

No sustituye HTTPS, la autenticación, la autorización
ni los mecanismos de seguridad del backend.

La clave permanece en memoria. Al recargar la aplicación
se pierde la posibilidad de descifrar registros anteriores.

Web Crypto API requiere un contexto seguro, como HTTPS
o localhost.

## Pendientes

- Comprobar el comportamiento con el backend definitivo.
- Revisar las políticas de seguridad del servidor.
- Determinar si los registros de diagnóstico deben
  conservarse en producción.

## Nota

No se implementó una función adicional para enviar datos.

HttpClient ya cumple esa responsabilidad.

Kasane Teto queda fuera de la implementación por KISS.
