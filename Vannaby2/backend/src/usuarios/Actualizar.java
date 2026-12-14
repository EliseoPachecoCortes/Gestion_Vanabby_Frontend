package usuarios;

import database.Conexion;
import java.sql.*;
import java.security.GeneralSecurityException;
import java.util.NoSuchElementException;

public class Actualizar {

    public static void actualizar(
        int id, int administradorId, DatosUsuario d
    ) throws SQLException, GeneralSecurityException {

        d.validar(false);

        if (id == administradorId && d.rolId() != 1)
            throw new IllegalArgumentException(
                "No puedes cambiar tu propio rol"
            );

        String hash = d.clave() == null || d.clave().isEmpty()
            ? null : Clave.generar(d.clave());

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                UPDATE vanabby.empleado
                SET nombre = ?, ap_paterno = ?, ap_materno = ?,
                    rol_id = ?, clave_hash = COALESCE(?, clave_hash)
                WHERE empleado_id = ?
                """)) {

            p.setString(1, d.nombre());
            p.setString(2, d.apPaterno());
            p.setString(3, d.apMaterno());
            p.setInt(4, d.rolId());
            p.setString(5, hash);
            p.setInt(6, id);

            if (p.executeUpdate() == 0)
                throw new NoSuchElementException("Usuario inexistente");
        }
    }
}
