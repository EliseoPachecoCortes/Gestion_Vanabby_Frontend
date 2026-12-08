package usuarios;

import database.Conexion;
import java.sql.*;
import java.security.GeneralSecurityException;

public class Registrar {

    public static int registrar(DatosUsuario d)
        throws SQLException, GeneralSecurityException {

        d.validar(true);

        try (Connection c = Conexion.conectar()) {

            try (PreparedStatement p = c.prepareStatement("""
                SELECT 1 FROM vanabby.empleado
                WHERE LOWER(nombre_usuario) = LOWER(?)
                """)) {

                p.setString(1, d.usuario());

                try (ResultSet r = p.executeQuery()) {
                    if (r.next())
                        throw new IllegalArgumentException(
                            "El usuario ya existe"
                        );
                }
            }

            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.empleado (
                    empleado_id, nombre_usuario, clave_hash,
                    nombre, ap_paterno, ap_materno, rol_id,
                    activo, bloqueado, intentos_fallidos, creado_en
                ) VALUES (
                    (SELECT COALESCE(MAX(empleado_id), 0) + 1
                     FROM vanabby.empleado),
                    ?, ?, ?, ?, ?, ?, TRUE, 0, 0, LOCALTIMESTAMP
                )
                RETURNING empleado_id
                """)) {

                p.setString(1, d.usuario());
                p.setString(2, Clave.generar(d.clave()));
                p.setString(3, d.nombre());
                p.setString(4, d.apPaterno());
                p.setString(5, d.apMaterno());
                p.setInt(6, d.rolId());

                try (ResultSet r = p.executeQuery()) {
                    r.next();
                    return r.getInt(1);
                }
            }
        }
    }
}
