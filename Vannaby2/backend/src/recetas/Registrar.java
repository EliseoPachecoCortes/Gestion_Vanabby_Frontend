package recetas;

import database.Conexion;
import java.sql.*;

public class Registrar {

    public static int guardar(DatosReceta datos) throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                int recetaId;

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.receta
                        (producto_id, rendimiento, tiempo_estimado_min)
                    VALUES (?, ?, ?)
                    RETURNING receta_id
                    """)) {

                    p.setInt(1, datos.productoId());
                    p.setInt(2, datos.rendimiento());
                    p.setInt(3, datos.tiempoMin());

                    try (ResultSet r = p.executeQuery()) {
                        r.next();
                        recetaId = r.getInt(1);
                    }
                }

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.receta_ingrediente
                        (receta_id, ingrediente_id, cantidad)
                    VALUES (?, ?, ?)
                    """)) {

                    for (var ingrediente : datos.ingredientes()) {
                        p.setInt(1, recetaId);
                        p.setInt(2, ingrediente.ingredienteId());
                        p.setBigDecimal(3, ingrediente.cantidad());
                        p.addBatch();
                    }

                    p.executeBatch();
                }

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.paso_receta
                        (receta_id, numero_paso, descripcion)
                    VALUES (?, ?, ?)
                    """)) {

                    int numero = 1;

                    for (String paso : datos.pasos()) {
                        p.setInt(1, recetaId);
                        p.setInt(2, numero++);
                        p.setString(3, paso);
                        p.addBatch();
                    }

                    p.executeBatch();
                }

                c.commit();
                return recetaId;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
