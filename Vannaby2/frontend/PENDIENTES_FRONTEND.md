# Estado actual y pendientes del frontend VANABBY

## Estado al 27 de noviembre de 2026

Se integró la generación de JSON en los ocho módulos del sistema:
Clientes, Productos, Envíos, Pagos, Almacén, Compras, Pedidos y Monitoreo.

El proyecto compila correctamente mediante Angular, sin errores ni
advertencias durante las compilaciones realizadas.

Esto no significa que todas las operaciones funcionen correctamente,
que estén conectadas al backend o que los datos generados coincidan
con los contratos definitivos de los endpoints.

## Etapas pendientes

- Implementar y reforzar las validaciones de los formularios.
- Revisar la documentación de los endpoints proporcionada por el backend.
- Adaptar los JSON, tipos de datos y métodos HTTP a dichos contratos.
- Revisar la seguridad de las comunicaciones y el tratamiento de datos.
- Retirar las impresiones de información de prueba en la consola.
- Implementar las interfaces de error correspondientes.

## Problemas y aspectos pendientes por módulo

### Clientes

- Comprobar el registro, edición y eliminación con registros reales.
- Revisar la correspondencia entre los campos de clientes y direcciones.
- Actualmente se genera JSON, pero las solicitudes de registro y
  edición utilizan FormData.

### Productos

- Comprobar las operaciones del catálogo y del inventario.
- Revisar la carga, sustitución y almacenamiento de imágenes.
- El JSON de las imágenes contiene metadatos, no el archivo binario.
- Las solicitudes de registro y edición utilizan FormData.

### Envíos

- Conectar los catálogos de pedidos, direcciones y empleados.
- Implementar la persistencia del registro y edición de envíos.
- El modal de actualización de estado existe, pero no tiene un
  botón que permita abrirlo desde la interfaz actual.
- Comprobar la coherencia entre estados y fechas de entrega.

### Pagos

- Conectar el registro de pagos con el backend.
- Comprobar montos, saldos pendientes y métodos de pago.
- La vista de pago exitoso no recibe una confirmación real del servidor.
- Completar la integración de facturación, tickets y reportes.
- Los JSON de impresión no generan por sí mismos documentos.
- El corte de caja carece todavía de identificadores reales de
  caja, turno y cajero.

### Almacén

- Revisar las validaciones del formulario de insumos.
- Comprobar la persistencia de las operaciones de inventario.
- Verificar existencias, unidades de medida, lotes y caducidades.
- Revisar las operaciones que todavía dependen de datos simulados.

### Compras

- Revisar las validaciones de proveedores y órdenes de compra.
- Comprobar el registro, recepción y cancelación de compras.
- Verificar que la recepción actualice correctamente el inventario
  tanto en el frontend como en la base de datos.
- Revisar los endpoints pendientes y las respuestas simuladas.

### Pedidos

- Implementar validaciones bloqueantes en el formulario.
- Revisar los catálogos simulados de estados y prioridades.
- Comprobar el registro, edición y cancelación de pedidos.
- Verificar la consistencia entre pedidos, ventas, pagos y envíos.
- El código QR del comprobante es ilustrativo y no funcional.

### Monitoreo

- Sustituir la información estática y simulada por datos reales.
- Conectar los indicadores, reportes y consultas de auditoría.
- El periodo personalizado utiliza actualmente los datos del mes.
- El campo de fecha de auditoría no participa en el filtrado actual.
- Las acciones de contacto, reasignación de repartidor e incidencias
  únicamente muestran notificaciones.
- El seguimiento del repartidor y su ubicación son ilustrativos.
- Las vistas de consumo y perfil de cliente contienen datos estáticos.

## Revisiones posteriores a las etapas pendientes

- Realizar pruebas funcionales de todas las operaciones.
- Comprobar la persistencia de los datos después de recargar la página.
- Verificar la integridad referencial y las transacciones del backend.
- Revisar la consistencia de información entre los ocho módulos.
- Comprobar los permisos de usuarios tanto en frontend como en backend.
- Probar respuestas incorrectas, errores HTTP y fallos de conexión.
- Comprobar el comportamiento ante registros inexistentes o duplicados.
- Revisar el comportamiento ante operaciones simultáneas.
- Eliminar o sustituir los datos simulados antes de producción.
- Revisar la compatibilidad de los modelos de ambos proyectos integrados.
- Realizar pruebas de integración con la base de datos definitiva.

## Consideraciones

Los JSON generados representan los datos disponibles en las interfaces
y no necesariamente los contratos definitivos del backend.

La validación del frontend no sustituye la validación del servidor.
Tampoco es posible garantizar la confidencialidad de los datos
procesados por el navegador frente al propio usuario del navegador.

Este documento no constituye una lista exhaustiva de errores.
Deberá actualizarse conforme se realicen las pruebas y se complete
la integración del sistema.

---

## Actualización — 28 de noviembre de 2026

Se implementaron las validaciones iniciales de los ocho módulos.

Consultar [VALIDACIONES_FRONTEND.md](VALIDACIONES_FRONTEND.md)
para conocer los cambios, limitaciones y pruebas pendientes.

La implementación compila correctamente, pero todavía requiere
revisión funcional y validación de las reglas de negocio.

---

## Actualización — Pantallas HTTP

Se implementaron las pantallas de respuesta HTTP y su
interceptor centralizado.

Consultar [RESPUESTAS_HTTP.md](RESPUESTAS_HTTP.md)
para conocer la implementación y las pruebas realizadas.

Las pruebas con el backend definitivo permanecen pendientes.

---

## Actualización — Cifrado de registros

Se implementaron las funciones Hatsune y Miku mediante
Web Crypto API y AES-GCM de 256 bits.

Consultar [CIFRADO_FRONTEND.md](CIFRADO_FRONTEND.md)
para conocer su funcionamiento, alcance y limitaciones.

Los contratos JSON y las solicitudes HTTP permanecen
sin modificaciones.

La conexión con el backend y la adaptación de los
endpoints continúan pendientes.
