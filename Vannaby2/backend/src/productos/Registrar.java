package productos;

import database.Conexion;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public final class Registrar {
    private Registrar() {}

    public static int registrar(DatosProducto datos) throws SQLException, IOException {
        Imagen.Guardada imagen = null;
        try (Connection conexion = Conexion.conectar()) {
            conexion.setAutoCommit(false);
            try {
                Consultar.bloquear(conexion);
                if (Consultar.existeSku(conexion, datos.sku(), null))
                    throw new Validaciones.Conflicto("El SKU ya está registrado");
                if (!Consultar.existeCategoria(conexion, datos.categoriaId()))
                    throw new Validaciones.ErrorValidacion("La categoría no existe");
                int productoId = Consultar.siguienteId(conexion, "producto", "producto_id");
                imagen = Imagen.guardar(datos.imagenBase64());
                try (PreparedStatement insercion = conexion.prepareStatement("""
                    INSERT INTO producto (
                        producto_id, sku, nombre, descripcion, imagen,
                        categoria_id, precio, tiempo_preparacion_min, creado_en
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, LOCALTIMESTAMP)
                    """)) {
                    insercion.setInt(1, productoId);
                    insercion.setString(2, datos.sku());
                    insercion.setString(3, datos.nombre());
                    insercion.setString(4, datos.descripcion());
                    insercion.setString(5, imagen == null ? null : imagen.referencia());
                    insercion.setInt(6, datos.categoriaId());
                    insercion.setBigDecimal(7, datos.precio());
                    insercion.setInt(8, datos.tiempoPreparacionMin());
                    insercion.executeUpdate();
                }
                Inventario.registrar(conexion, productoId,
                    datos.stockDisponible(), datos.stockMinimo());
                conexion.commit();
                return productoId;
            } catch (SQLException | IOException | RuntimeException error) {
                Inventario.rollback(conexion);
                Imagen.eliminar(imagen);
                throw error;
            }
        }
    }
}
