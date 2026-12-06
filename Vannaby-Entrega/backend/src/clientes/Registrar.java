package clientes;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public class Registrar {

    public static boolean registrar(
        int clienteId,
        String nombre,
        String apPaterno,
        String apMaterno,
        String telefono,
        String correo
    ) throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            return registrar(conexion, clienteId, nombre, apPaterno, apMaterno, telefono, correo);
        }
    }

    public static boolean registrar(Connection conexion, 
        int clienteId,
        String nombre,
        String apPaterno,
        String apMaterno,
        String telefono,
        String correo
    ) throws SQLException {

        String sql = """
            INSERT INTO cliente (
                cliente_id,
                nombre,
                ap_paterno,
                ap_materno,
                telefono,
                correo,
                creado_en
            ) VALUES (?, ?, ?, ?, ?, ?, LOCALTIMESTAMP)
            """;

        try (
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, clienteId);
            sentencia.setString(2, nombre);
            sentencia.setString(3, apPaterno);
            sentencia.setString(4, apMaterno);
            sentencia.setString(5, telefono);
            sentencia.setString(6, correo);

            return sentencia.executeUpdate() == 1;
        }
    }
}
