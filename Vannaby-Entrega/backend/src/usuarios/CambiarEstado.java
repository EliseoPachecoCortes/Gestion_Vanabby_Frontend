package usuarios;

import database.Conexion;
import java.sql.*;
import java.util.NoSuchElementException;

public class CambiarEstado {

    public static void cambiar(
        int id, int administradorId, boolean activo
    ) throws SQLException {

        if (id == administradorId && !activo)
            throw new IllegalArgumentException(
                "No puedes desactivar tu propia cuenta"
            );

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                UPDATE vanabby.empleado
                SET activo = ?
                WHERE empleado_id = ?
                """)) {

            p.setBoolean(1, activo);
            p.setInt(2, id);

            if (p.executeUpdate() == 0)
                throw new NoSuchElementException("Usuario inexistente");
        }
    }
}
