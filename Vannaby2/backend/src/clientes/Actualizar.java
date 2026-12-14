package clientes;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public class Actualizar {

    public static boolean actualizar(
        int clienteId,
        String nombre,
        String apPaterno,
        String apMaterno,
        String telefono,
        String correo
    ) throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            return actualizar(conexion, clienteId, nombre, apPaterno, apMaterno, telefono, correo);
        }
    }

    public static boolean actualizar(Connection conexion, 
        int clienteId,
        String nombre,
        String apPaterno,
        String apMaterno,
        String telefono,
        String correo
    ) throws SQLException {

        String sql = """
            UPDATE cliente
            SET nombre = ?,
                ap_paterno = ?,
                ap_materno = ?,
                telefono = ?,
                correo = ?
            WHERE cliente_id = ?
            """;

        try (
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setString(1, nombre);
            sentencia.setString(2, apPaterno);
            sentencia.setString(3, apMaterno);
            sentencia.setString(4, telefono);
            sentencia.setString(5, correo);
            sentencia.setInt(6, clienteId);

            return sentencia.executeUpdate() == 1;
        }
    }
}
