package productos;

import database.Conexion;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public final class Actualizar {
    private Actualizar() {}

    public static void actualizar(int productoId, DatosProducto datos)
        throws SQLException, IOException {
        Imagen.Guardada nueva = null;
        String anterior = null;
        try (Connection conexion = Conexion.conectar()) {
            conexion.setAutoCommit(false);
            try {
                Consultar.bloquear(conexion);
                anterior = imagenActual(conexion, productoId);
                if (anterior == null && !Consultar.existeProducto(conexion, productoId))
                    throw new Validaciones.NoEncontrado("El producto no existe");
                Inventario.asegurarSinDuplicados(conexion, productoId);
                if (Consultar.existeSku(conexion, datos.sku(), productoId))
                    throw new Validaciones.Conflicto("El SKU ya está registrado");
                if (!Consultar.existeCategoria(conexion, datos.categoriaId()))
                    throw new Validaciones.ErrorValidacion("La categoría no existe");
                nueva = Imagen.guardar(datos.imagenBase64());
                String referencia = nueva == null ? anterior : nueva.referencia();
                try (PreparedStatement actualizacion = conexion.prepareStatement("""
                    UPDATE producto
                    SET sku = ?, nombre = ?, descripcion = ?, imagen = ?,
                        categoria_id = ?, precio = ?, tiempo_preparacion_min = ?
                    WHERE producto_id = ?
                    """)) {
                    actualizacion.setString(1, datos.sku());
                    actualizacion.setString(2, datos.nombre());
                    actualizacion.setString(3, datos.descripcion());
                    actualizacion.setString(4, referencia);
                    actualizacion.setInt(5, datos.categoriaId());
                    actualizacion.setBigDecimal(6, datos.precio());
                    actualizacion.setInt(7, datos.tiempoPreparacionMin());
                    actualizacion.setInt(8, productoId);
                    if (actualizacion.executeUpdate() == 0)
                        throw new Validaciones.NoEncontrado("El producto no existe");
                }
                Inventario.actualizarORegistrar(conexion, productoId,
                    datos.stockDisponible(), datos.stockMinimo());
                conexion.commit();
            } catch (SQLException | IOException | RuntimeException error) {
                Inventario.rollback(conexion);
                Imagen.eliminar(nueva);
                throw error;
            }
        }
        if (nueva != null) Imagen.eliminarReferencia(anterior);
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
