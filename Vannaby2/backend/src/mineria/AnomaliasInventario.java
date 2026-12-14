package mineria;

import java.sql.SQLException;
import java.util.*;

public class AnomaliasInventario {

    public static List<Map<String, Object>> listar()
        throws SQLException {

        return Consulta.listar("""
            SELECT li.lote_id, li.numero_lote, i.ingrediente_id, i.nombre AS ingrediente,
                   li.cantidad, um.simbolo AS unidad_medida, li.fecha_caducidad,
                   li.fecha_caducidad - CURRENT_DATE AS dias_hasta_caducidad,
                   CASE WHEN li.fecha_caducidad < CURRENT_DATE THEN 'Caducado' ELSE 'Por caducar' END AS alerta
            FROM vanabby.lote_inventario li
            JOIN vanabby.ingrediente i USING (ingrediente_id)
            LEFT JOIN vanabby.unidad_medida um ON um.unidad_medida_id = li.unidad_medida_id
            WHERE li.cantidad > 0
              AND li.fecha_caducidad IS NOT NULL
              AND li.fecha_caducidad <= CURRENT_DATE + 7
            ORDER BY li.fecha_caducidad, i.nombre, li.numero_lote
            """);
    }
}
