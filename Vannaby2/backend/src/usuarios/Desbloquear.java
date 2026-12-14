package usuarios;

import database.Conexion;
import java.sql.*;
import java.util.NoSuchElementException;

public class Desbloquear {

    public static void desbloquear(int id, int administradorId)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.empleado
                    SET bloqueado = 0, intentos_fallidos = 0
                    WHERE empleado_id = ?
                    """)) {

                    p.setInt(1, id);

                    if (p.executeUpdate() == 0)
                        throw new NoSuchElementException(
                            "Usuario inexistente"
                        );
                }

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.bloqueo
                    SET fecha_desbloqueo = LOCALTIMESTAMP,
                        desbloqueado_por_empleado_id = ?
                    WHERE empleado_id = ?
                      AND fecha_desbloqueo IS NULL
                    """)) {

                    p.setInt(1, administradorId);
                    p.setInt(2, id);
                    p.executeUpdate();
                }

                c.commit();

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
