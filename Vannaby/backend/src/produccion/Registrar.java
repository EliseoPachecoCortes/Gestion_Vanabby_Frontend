package produccion;

import database.Conexion;
import java.sql.*;
import java.util.NoSuchElementException;

public class Registrar {

    public static int registrar(DatosProduccion datos)
        throws SQLException {

        if (datos == null || datos.productoId() <= 0 ||
            datos.unidades() <= 0)
            throw new IllegalArgumentException("Datos incorrectos");

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                int recetaId;
                int rendimiento;

                try (PreparedStatement p = c.prepareStatement("""
                    SELECT r.receta_id, r.rendimiento
                    FROM vanabby.receta r
                    JOIN vanabby.producto p
                        ON p.producto_id = r.producto_id
                    WHERE p.producto_id = ?
                    ORDER BY r.receta_id DESC
                    LIMIT 1
                    FOR UPDATE OF p
                    """)) {

                    p.setInt(1, datos.productoId());

                    try (ResultSet r = p.executeQuery()) {
                        if (!r.next())
                            throw new NoSuchElementException(
                                "El producto no tiene receta"
                            );

                        recetaId = r.getInt("receta_id");
                        rendimiento = r.getInt("rendimiento");
                    }
                }

                if (rendimiento <= 0)
                    throw new IllegalStateException("Rendimiento incorrecto");

                int id;

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.produccion (
                        producto_id, receta_id, empleado_id, unidades
                    ) VALUES (?, ?, ?, ?)
                    RETURNING produccion_id
                    """)) {

                    p.setInt(1, datos.productoId());
                    p.setInt(2, recetaId);
                    p.setObject(3, datos.empleadoId());
                    p.setInt(4, datos.unidades());

                    try (ResultSet r = p.executeQuery()) {
                        r.next();
                        id = r.getInt(1);
                    }
                }

                Consumo.descontar(
                    c, id, recetaId, datos.unidades(), rendimiento
                );

                Stock.incrementar(c, datos.productoId(), datos.unidades());

                c.commit();
                return id;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
