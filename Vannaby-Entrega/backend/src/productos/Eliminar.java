package productos;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public final class Eliminar {
    private Eliminar() {}

    public static void eliminar(int productoId) throws SQLException {
        String imagen;
        try (Connection conexion = Conexion.conectar()) {
            conexion.setAutoCommit(false);
            try {
                Consultar.bloquear(conexion);
                imagen = imagenActual(conexion, productoId);
                if (imagen == null && !Consultar.existeProducto(conexion, productoId))
                    throw new Validaciones.NoEncontrado("El producto no existe");
                Inventario.asegurarSinDuplicados(conexion, productoId);
                try (PreparedStatement eliminarInventario = conexion.prepareStatement(
                    "DELETE FROM inventario_producto WHERE producto_id = ?")) {
                    eliminarInventario.setInt(1, productoId);
                    eliminarInventario.executeUpdate();
                }
                try (PreparedStatement eliminarProducto = conexion.prepareStatement(
                    "DELETE FROM producto WHERE producto_id = ?")) {
                    eliminarProducto.setInt(1, productoId);
                    if (eliminarProducto.executeUpdate() == 0)
                        throw new Validaciones.NoEncontrado("El producto no existe");
                }
                conexion.commit();
            } catch (SQLException | RuntimeException error) {
                Inventario.rollback(conexion);
                throw error;
            }
        }
        Imagen.eliminarReferencia(imagen);
    }

    private static String imagenActual(Connection conexion, int productoId) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(
            "SELECT imagen FROM producto WHERE producto_id = ?")) {
            consulta.setInt(1, productoId);
            try (ResultSet fila = consulta.executeQuery()) {
                return fila.next() ? fila.getString(1) : null;
            }
        }
    }
}
