package mineria;

import database.Conexion;
import java.sql.*;
import java.util.*;

public class Consulta {

    public static List<Map<String, Object>> listar(String sql)
        throws SQLException {

        List<Map<String, Object>> filas = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement(sql);
             ResultSet r = p.executeQuery()) {

            var columnas = r.getMetaData();

            while (r.next()) {
                Map<String, Object> fila = new LinkedHashMap<>();

                for (int i = 1; i <= columnas.getColumnCount(); i++) {
                    Object valor = r.getObject(i);

                    if (valor instanceof java.sql.Date fecha)
                        valor = fecha.toString();

                    fila.put(columnas.getColumnLabel(i), valor);
                }

                filas.add(fila);
            }
        }

        return filas;
    }
}
