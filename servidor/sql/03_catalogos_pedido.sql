-- En el dump, estado_pedido y prioridad vienen vacías, y pedido exige ambos (NOT NULL).
-- Se cargan los valores que usan las pantallas de Pedidos y Producción, solo si la tabla está vacía.
INSERT INTO vanabby.estado_pedido (nombre_estado)
SELECT x FROM unnest(ARRAY['Pendiente','En preparación','Listo','En reparto','Entregado','Cancelado']) AS x
WHERE NOT EXISTS (SELECT 1 FROM vanabby.estado_pedido);

INSERT INTO vanabby.prioridad (nombre_prioridad)
SELECT x FROM unnest(ARRAY['Urgente','Normal','No urgente']) AS x
WHERE NOT EXISTS (SELECT 1 FROM vanabby.prioridad);
