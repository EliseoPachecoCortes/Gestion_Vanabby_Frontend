package usuarios;

import database.Conexion;
import java.sql.*;

public class Autorizacion {

    public static boolean esAdministrador(int id) throws SQLException {

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                SELECT 1
                FROM vanabby.empleado
                WHERE empleado_id = ?
                  AND rol_id = 1
                  AND activo = TRUE
                  AND COALESCE(bloqueado, 0) = 0
                """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                return r.next();
            }
        }
    }
}
