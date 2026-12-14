package empleados;

import database.Conexion;
import java.sql.*;
import java.util.HexFormat;
import java.security.MessageDigest;
import java.security.GeneralSecurityException;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class Autenticar {

    public record Usuario(
        int id,
        String usuario,
        String nombre,
        int id_rol,
        String rol
    ) {}

    public static Usuario autenticar(String usuario, String clave)
            throws SQLException, GeneralSecurityException {

        if (usuario == null || clave == null)
            return null;

        String sql = """
            SELECT e.empleado_id, e.nombre_usuario,
                   CONCAT_WS(' ', e.nombre, e.ap_paterno, e.ap_materno) AS nombre,
                   e.rol_id, e.clave_hash, e.bloqueado,
                   e.activo, e.intentos_fallidos, r.nombre_rol
            FROM vanabby.empleado e
            JOIN vanabby.rol r ON r.rol_id = e.rol_id
            WHERE e.nombre_usuario = ?
            FOR UPDATE OF e
            """;

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try (PreparedStatement p = c.prepareStatement(sql)) {
                p.setString(1, usuario);

                try (ResultSet r = p.executeQuery()) {
                    if (!r.next() || !r.getBoolean("activo")
                        || r.getInt("bloqueado") != 0) {
                        c.rollback();
                        return null;
                    }

                    int id = r.getInt("empleado_id");

                    if (!comprobarClave(clave, r.getString("clave_hash"))) {

                        int intentos = r.getInt("intentos_fallidos") + 1;
                        boolean bloquear = intentos >= 3;

                        try (PreparedStatement actualizar = c.prepareStatement("""
                            UPDATE vanabby.empleado
                            SET intentos_fallidos = ?,
                                bloqueado = ?,
                                ultimo_intento = LOCALTIMESTAMP
                            WHERE empleado_id = ?
                            """)) {

                            actualizar.setInt(1, intentos);
                            actualizar.setInt(2, bloquear ? 1 : 0);
                            actualizar.setInt(3, id);
                            actualizar.executeUpdate();
                        }

                        if (bloquear) {
                            try (PreparedStatement bloqueo = c.prepareStatement("""
                                INSERT INTO vanabby.bloqueo (
                                    bloqueo_id, empleado_id,
                                    fecha_bloqueo, intentos_acumulados, motivo
                                ) VALUES (
                                    (SELECT COALESCE(MAX(bloqueo_id), 0) + 1
                                     FROM vanabby.bloqueo),
                                    ?, LOCALTIMESTAMP, ?,
                                    'Tres intentos fallidos de acceso'
                                )
                                """)) {

                                bloqueo.setInt(1, id);
                                bloqueo.setInt(2, intentos);
                                bloqueo.executeUpdate();
                            }
                        }

                        c.commit();
                        return null;
                    }

                    Usuario resultado = new Usuario(
                        id,
                        r.getString("nombre_usuario"),
                        r.getString("nombre"),
                        r.getInt("rol_id"),
                        r.getString("nombre_rol")
                    );

                    try (PreparedStatement actualizar = c.prepareStatement("""
                        UPDATE vanabby.empleado
                        SET intentos_fallidos = 0,
                            ultimo_intento = LOCALTIMESTAMP
                        WHERE empleado_id = ?
                        """)) {

                        actualizar.setInt(1, id);
                        actualizar.executeUpdate();
                    }

                    c.commit();
                    return resultado;
                }

            } catch (SQLException | GeneralSecurityException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    private static boolean comprobarClave(String clave, String hash)
            throws GeneralSecurityException {

        if (hash == null)
            return false;

        String[] partes = hash.split("\\$");

        if (partes.length != 4 || !partes[0].equals("pbkdf2"))
            return false;

        try {
            int iteraciones = Integer.parseInt(partes[1]);

            byte[] salt = HexFormat.of().parseHex(partes[2]);
            byte[] esperado = HexFormat.of().parseHex(partes[3]);

            PBEKeySpec especificacion = new PBEKeySpec(
                clave.toCharArray(), salt, iteraciones, 256
            );

            try {
                byte[] calculado = SecretKeyFactory
                    .getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(especificacion)
                    .getEncoded();

                return MessageDigest.isEqual(esperado, calculado);
            } finally {
                especificacion.clearPassword();
            }

        } catch (IllegalArgumentException error) {
            return false;
        }
    }
}
