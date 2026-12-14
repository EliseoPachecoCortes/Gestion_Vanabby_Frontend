package usuarios;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public static List<Usuario> listar() throws SQLException {

        List<Usuario> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                SELECT e.empleado_id, e.nombre_usuario,
                       e.nombre, e.ap_paterno, e.ap_materno,
                       CONCAT_WS(' ', e.nombre, e.ap_paterno,
                           e.ap_materno) AS nombre_completo,
                       e.rol_id, r.nombre_rol, e.activo,
                       e.bloqueado, e.intentos_fallidos,
                       (SELECT b.motivo
                        FROM vanabby.bloqueo b
                        WHERE b.empleado_id = e.empleado_id
                          AND b.fecha_desbloqueo IS NULL
                        ORDER BY b.fecha_bloqueo DESC
                        LIMIT 1) AS motivo
                FROM vanabby.empleado e
                LEFT JOIN vanabby.rol r ON r.rol_id = e.rol_id
                ORDER BY e.empleado_id
                """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Usuario(
                    r.getInt("empleado_id"),
                    r.getString("nombre_usuario"),
                    r.getString("nombre_completo"),
                    r.getString("nombre"),
                    r.getString("ap_paterno"),
                    r.getString("ap_materno"),
                    r.getInt("rol_id"),
                    r.getString("nombre_rol"),
                    r.getBoolean("activo"),
                    r.getInt("bloqueado") != 0,
                    r.getInt("intentos_fallidos"),
                    r.getString("motivo")
                ));
            }
        }

        return lista;
    }
}
