# Vannaby - Avance del backend

Fecha: 3 de diciembre de 2026.
Proyecto: Gestion de Proyectos de Software.

## Tecnologias

- Java 21 LTS.
- Maven.
- Apache Tomcat embebido.
- Jakarta Servlets.
- JDBC.
- PostgreSQL.
- Gson para el intercambio de JSON.
- Angular para las pruebas de integracion.

## Modulos desarrollados

| Modulo | Implementacion | Estado |
|---|---|---|
| Clientes | Registro, consulta, actualizacion, eliminacion y domicilios | Registro, consulta y actualizacion comprobados |
| Productos | CRUD, categorias, imagenes e inventario | Funcional |
| Almacen | CRUD de insumos, existencias, lotes y unidades de medida | Funcional |
| Compras | Proveedores, ordenes, recepcion y cancelacion | Funcional |
| Pedidos | Registro, consulta, edicion, estados, prioridades y cancelacion | Edicion completa pendiente de comprobar |
| Envios | Registro, consulta, actualizacion y estados | Funcional; modal de estado pendiente de confirmar |
| Pagos | Pendiente | Sin implementar |
| Monitoreo | Pendiente | Sin implementar |

## Organizacion del codigo

El backend utiliza una estructura monolitica modular.

Cada modulo dispone de su propio paquete y archivos separados
para sus operaciones, modelos y servlets.

Las operaciones se organizan mediante archivos como:

- Consultar.java
- Registrar.java
- Actualizar.java
- Eliminar.java
- Cancelar.java
- CambiarEstado.java

La conexion a PostgreSQL y el procesamiento de JSON se comparten
entre los modulos.

## Integracion entre modulos

- Compras incorpora los lotes recibidos al inventario de Almacen.
- Pedidos utiliza los registros de Clientes y Productos.
- Pedidos genera ventas, detalles de venta y envios.
- Envios actualiza el estado del pedido correspondiente.
- La cancelacion de un pedido cancela su venta pendiente.

## Cambios en la base de datos

Se incorporaron las siguientes columnas:

Tabla ingrediente:
- categoria
- stock_minimo

Tabla pedido:
- motivo_cancelacion
- comentario_cancelacion

Los cambios se encuentran en database/estructura_vanabby.sql.

## Ejecucion local

Base de datos: vannabyDB.
Esquema: vanabby.
Puerto del backend: 8083.
Puerto del frontend: 4200.

Configurar las variables de entorno DB_USER y DB_PASSWORD
con las credenciales locales de PostgreSQL.

Desde el directorio backend:

    mvn compile
    mvn dependency:build-classpath -Dmdep.outputFile=target/classpath.txt
    java -cp "target/classes:$(cat target/classpath.txt)" Servidor

## Integracion con Angular

Configurar environment.ts:

    apiUrl: 'http://127.0.0.1:8083/api'
    usarMock: false

El modulo Clientes utiliza:

    /api/clientes/gestion
    /api/clientes/gestion/:id

El directorio utilizado por Pedidos conserva:

    /api/clientes

El catalogo de pedidos utilizado por Envios utiliza:

    /api/envios/pedidos

## Pendientes

- Implementar Pagos y Monitoreo.
- Confirmar la eliminacion de clientes.
- Comprobar la edicion completa de pedidos.
- Comprobar el modal de cambio de estado de envios.
- Mejorar la gestion de ingredientes con multiples lotes.
- Corregir la presentacion de fechas en Angular.
- Integrar la autenticacion y los permisos en el backend.
- Revisar las interfaces y su facilidad de uso.

Esta entrega corresponde a una primera version funcional
del backend, orientada a la integracion con PostgreSQL y Angular.
