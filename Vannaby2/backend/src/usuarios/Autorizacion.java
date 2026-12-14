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

    public static boolean puedeGestionarProductos(int id) throws SQLException {
        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                SELECT 1
                FROM vanabby.empleado e
                JOIN vanabby.rol r ON r.rol_id = e.rol_id
                WHERE e.empleado_id = ?
                  AND UPPER(TRIM(r.nombre_rol)) IN ('ADMIN', 'ADMINISTRADOR', 'GERENTE')
                  AND e.activo = TRUE
                  AND COALESCE(e.bloqueado, 0) = 0
                """)) {
            p.setInt(1, id);
            try (ResultSet r = p.executeQuery()) {
                return r.next();
            }
        }
    }
}
