package usuarios;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class Roles {

    public record Rol(
        int id,
        String nombre,
        String descripcion,
        List<String> permisos
    ) {}

    public static List<Rol> listar() throws SQLException {

        List<Rol> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                SELECT r.rol_id, r.nombre_rol, r.descripcion,
                       ARRAY(
                           SELECT pe.nombre_permiso
                           FROM vanabby.rol_permiso rp
                           JOIN vanabby.permiso pe
                             ON pe.permiso_id = rp.permiso_id
                           WHERE rp.rol_id = r.rol_id
                           ORDER BY pe.permiso_id
                       ) AS permisos
                FROM vanabby.rol r
                ORDER BY r.rol_id
                """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Rol(
                    r.getInt("rol_id"),
                    r.getString("nombre_rol"),
                    r.getString("descripcion"),
                    List.of((String[]) r.getArray("permisos").getArray())
                ));
            }
        }

        return lista;
    }
}
