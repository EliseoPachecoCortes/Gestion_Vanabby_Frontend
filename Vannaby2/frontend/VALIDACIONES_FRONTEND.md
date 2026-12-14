# Validaciones del Frontend — Vannaby

Fecha: 28 de noviembre de 2026.

## 1. Objetivo

Validar los datos introducidos en los ocho módulos del frontend
Angular antes de generar solicitudes de operaciones.

Las validaciones se separaron de los componentes para facilitar
su mantenimiento. No se instalaron dependencias adicionales.

## 2. Organización

```text
src/app/
├── core/utils/validaciones.ts
├── clientes/validaciones.ts
├── productos/validaciones.ts
├── envios/validaciones.ts
├── pagos/validaciones.ts
└── pages/
    ├── almacen/validaciones.ts
    ├── compras/validaciones.ts
    ├── pedidos/validaciones.ts
    └── monitoreo/validaciones.ts
```

## 3. Funciones compartidas

- validarObligatorio: textos no vacíos.
- validarTelefono: exactamente 10 dígitos.
- validarCodigoPostal: exactamente 5 dígitos.
- validarNombre: letras Unicode y separadores permitidos.
- validarDireccion: letras, números y signos habituales.
- validarCorreo: estructura básica del correo.
- validarIdentificador: entero positivo seguro.
- validarEntero: enteros con un mínimo permitido.
- validarDecimal: decimales finitos.
- validarImporte: importes con hasta dos decimales.
- validarFecha: formato y existencia de fechas.
- validarFechaHora: fechas y horas.
- validarTexto: caracteres permitidos en textos generales.

## 4. Cambios por módulo

### Clientes

Validación de nombres, apellidos, teléfonos, correos,
direcciones, códigos postales e identificadores.
Validación previa al JSON y envío HTTP.

### Productos

SKU, nombres, descripciones, precios no negativos con hasta
dos decimales, existencias y tiempos de preparación enteros
no negativos, categorías e identificadores.
Se conserva la validación de imágenes JPG, PNG y WebP
con un máximo de 5 MB.

### Envíos

Identificadores, costos, fechas, observaciones y estados.
La entrega no puede preceder a la salida.
El JSON se genera después de validar.

### Pagos

Identificadores, importes positivos, saldo pendiente cuando
esté disponible, efectivo suficiente, referencia de transferencia,
formato básico del RFC, razón social y opciones de CFDI.
Validaciones del corte de caja, exportación e impresión.

### Almacén

Nombres, categorías, unidades de medida, existencias decimales
no negativas, stock mínimo, costos, caducidad e identificadores.

### Compras

Datos del proveedor, teléfonos, correos, domicilios y códigos
postales. Existencia de proveedores e insumos, cantidades
positivas, fechas, lotes, duplicados en recepciones,
identificadores y estados.

### Pedidos

Clientes, productos, direcciones, modalidades, fechas, horas,
cantidades enteras positivas, precios, duplicados, estados,
prioridades, cancelaciones y permisos.
Se eliminaron las conversiones silenciosas de cantidades inválidas.

### Monitoreo

Periodos, grupos, folios, filtros, acciones de seguimiento,
consultas y exportaciones de auditoría.
Comprobación de registros para inspección e impresión
y permisos de acceso mediante URL.

## 5. Trabajo pendiente para el compañero

### Revisión de expresiones regulares

Revisar core/utils/validaciones.ts y los archivos
validaciones.ts de cada módulo.

Comprobar que las expresiones regulares admitan información
legítima: acentos, apellidos compuestos, razones sociales,
domicilios alfanuméricos y nombres comerciales.

Ajustar las longitudes máximas al contrato del backend.
La longitud de una columna destinada a información cifrada
no equivale a la longitud máxima del dato original.

### Pruebas funcionales

Ejecutar:

    npx ng serve

Acceder a http://localhost:4200 y probar:

- Campos vacíos o compuestos únicamente por espacios.
- Letras en campos numéricos y números en nombres personales.
- Caracteres especiales no permitidos.
- Teléfonos de 9, 10 y 11 dígitos.
- Correos y códigos postales válidos e inválidos.
- Números negativos, decimales y excesivamente grandes.
- Fechas inexistentes o cronológicamente incorrectas.
- Identificadores inexistentes y registros duplicados.
- Pulsaciones repetidas del botón de guardar.
- Edición, eliminación y cancelación.
- Operaciones sin permisos suficientes.

Comprobar que:

1. Se muestran mensajes comprensibles.
2. Se conservan los datos introducidos cuando corresponda.
3. No se genera JSON de operaciones inválidas.
4. No se envían solicitudes de modificación inválidas.
5. La interfaz continúa funcionando después del error.
6. Los datos válidos permiten continuar.

Documentar cada error indicando módulo, operación, datos
introducidos, resultado esperado y resultado obtenido.

### Reglas de negocio

Revisar longitudes, obligatoriedad, precisión y límites numéricos,
disponibilidad de existencias, transiciones de estados,
relaciones entre registros, duplicados, lotes, cancelaciones,
requisitos fiscales y permisos.

Estas reglas todavía no están completamente definidas
ni implementadas.

## 6. Estado de las pruebas

Los ocho módulos compilaron correctamente mediante npx ng build.
La última compilación finalizó en 3.799 segundos.

Se comprobó manualmente que Clientes rechaza un nombre
con caracteres no permitidos.

Las pruebas funcionales exhaustivas siguen pendientes.
Compilar correctamente no garantiza el funcionamiento del sistema.

## 7. Limitaciones

- Existen catálogos vacíos y datos simulados.
- Algunos módulos carecen de conexión completa al backend.
- Pedidos depende provisionalmente de catálogos mock.
- El periodo personalizado de Monitoreo utiliza datos del mes.
- La fecha de auditoría se valida, pero no se aplica al filtrado.
- Falta revisar el acceso al modal de estados de Envíos.
- Facturación, impresión y corte de caja no representan
  necesariamente operaciones confirmadas por el servidor.
- El RFC no se verifica ante el SAT.
- Los JSON de diagnóstico permanecen visibles en consola.
- No se garantiza compatibilidad con los endpoints definitivos.

Las validaciones del frontend pueden manipularse y no sustituyen
las validaciones, autorizaciones y restricciones del backend.

## 8. Etapas pendientes

1. Pruebas funcionales y corrección de validaciones.
2. Revisión del documento de endpoints.
3. Adaptación de JSON y solicitudes HTTP.
4. Tratamiento y exposición de información sensible.
5. Pantallas y mensajes de error.
6. Pruebas de integración con backend y base de datos.

La implementación inicial de validaciones está terminada.
Su revisión funcional y corrección permanecen pendientes.
