package productos;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public final class Eliminar {
    private Eliminar() {}

    public static void eliminar(int productoId) throws SQLException {
        try (Connection conexion = Conexion.conectar();
             PreparedStatement consulta = conexion.prepareStatement(
                 "UPDATE producto SET activo = FALSE WHERE producto_id = ?")) {

            consulta.setInt(1, productoId);

            if (consulta.executeUpdate() == 0)
                throw new Validaciones.NoEncontrado("El producto no existe");
        }
    }
}
