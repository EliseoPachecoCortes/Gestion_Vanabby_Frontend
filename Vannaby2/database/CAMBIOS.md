# Actualización del modelo relacional

Fecha: 6 de diciembre de 2026.

El modelo original de 35 tablas se amplió a 38 tablas.

## Tablas incorporadas

- produccion: registro de productos elaborados.
- detalle_produccion: consumo de ingredientes por lote mediante FEFO.
- corte_caja: registro diario de ingresos y conciliación de efectivo.

## Archivos SQL

- estructura_vanabby.sql: estructura original.
- estructura_actual_postgresql.sql: estructura completa actualizada.
- ampliacion_produccion.sql: ampliación del módulo de Producción.
- ampliacion_corte_caja.sql: ampliación del módulo de Pagos.
- datos_prueba.sql: datos de prueba originales.

La estructura actualizada ya incluye las ampliaciones.
No ejecutar nuevamente las ampliaciones sobre dicha estructura.

## Configuración

- PostgreSQL: vannabyDB, esquema vanabby.
- Backend: Java 21, Maven y Tomcat embebido.
- Variables de conexión: DB_USER y DB_PASSWORD.
- Puerto del backend: 8083.
- Frontend integrado: frontend_2, puerto 4200.
- Frontend Angular original: frontend.

## Pendientes

- Actualizar los diagramas relacionales de MySQL Workbench.
- Definir la matriz definitiva de permisos de los siete roles.
- El corte diario no impide cobros posteriores.
- Monitoreo no incluye GPS, reseñas ni auditoría integral.
- Revisar la compatibilidad de los datos de prueba originales
  con la estructura actualizada.
