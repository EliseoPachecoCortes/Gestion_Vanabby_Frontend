package monitoreo;

import java.sql.*;
import java.util.*;

class Consulta {

    static List<Map<String, Object>> filas(
        Connection c, String sql, Object... parametros
    ) throws SQLException {

        List<Map<String, Object>> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement(sql)) {

            for (int i = 0; i < parametros.length; i++)
                p.setObject(i + 1, parametros[i]);

            try (ResultSet r = p.executeQuery()) {

                ResultSetMetaData meta = r.getMetaData();

                while (r.next()) {
                    Map<String, Object> fila = new LinkedHashMap<>();

                    for (int i = 1; i <= meta.getColumnCount(); i++)
                        fila.put(meta.getColumnLabel(i), r.getObject(i));

                    lista.add(fila);
                }
            }
        }

        return lista;
    }
}
