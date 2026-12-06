package productos;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public final class Inventario {
    private Inventario() {}

    public record DatosStock(int productoId, int stockDisponible, int stockMinimo) {}

    public static void guardar(DatosStock datos) throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            conexion.setAutoCommit(false);
            try {
                Consultar.bloquear(conexion);
                if (!Consultar.existeProducto(conexion, datos.productoId()))
                    throw new Validaciones.NoEncontrado("El producto no existe");
                asegurarSinDuplicados(conexion, datos.productoId());
                actualizarORegistrar(conexion, datos.productoId(),
                    datos.stockDisponible(), datos.stockMinimo());
                conexion.commit();
            } catch (SQLException | RuntimeException error) {
                rollback(conexion);
                throw error;
            }
        }
    }

    static void asegurarSinDuplicados(Connection conexion, int productoId) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(
            "SELECT COUNT(*) FROM inventario_producto WHERE producto_id = ?")) {
            consulta.setInt(1, productoId);
            try (ResultSet fila = consulta.executeQuery()) {
                fila.next();
                if (fila.getInt(1) > 1)
                    throw new Validaciones.Conflicto(
                        "El producto tiene inventarios duplicados");
            }
        }
    }

    static void registrar(Connection conexion, int productoId,
                          int disponible, int minimo) throws SQLException {
        int id = Consultar.siguienteId(conexion,
            "inventario_producto", "inv_producto_id");
        try (PreparedStatement insercion = conexion.prepareStatement("""
            INSERT INTO inventario_producto (
                inv_producto_id, producto_id, stock_disponible,
                stock_minimo, actualizado_en
            ) VALUES (?, ?, ?, ?, LOCALTIMESTAMP)
            """)) {
            insercion.setInt(1, id);
            insercion.setInt(2, productoId);
            insercion.setInt(3, disponible);
            insercion.setInt(4, minimo);
            insercion.executeUpdate();
        }
    }

    static void actualizarORegistrar(Connection conexion, int productoId,
                                     int disponible, int minimo) throws SQLException {
        int actualizados;
        try (PreparedStatement actualizacion = conexion.prepareStatement("""
            UPDATE inventario_producto
            SET stock_disponible = ?, stock_minimo = ?, actualizado_en = LOCALTIMESTAMP
            WHERE producto_id = ?
            """)) {
            actualizacion.setInt(1, disponible);
            actualizacion.setInt(2, minimo);
            actualizacion.setInt(3, productoId);
            actualizados = actualizacion.executeUpdate();
        }
        if (actualizados == 0) registrar(conexion, productoId, disponible, minimo);
        else if (actualizados > 1)
            throw new Validaciones.Conflicto("El producto tiene inventarios duplicados");
    }

    static void rollback(Connection conexion) {
        try { conexion.rollback(); }
        catch (SQLException ignorado) { }
    }
}
