package almacen;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static almacen.Consultar.consultar;
import static almacen.Existencias.guardarExistencia;
import static almacen.Existencias.cero;

public class Guardar {

    static Ingrediente guardar(Integer id, Ingrediente datos)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                boolean nuevo = id == null;

                String sql = nuevo ? """
                    INSERT INTO vanabby.ingrediente (
                        nombre, unidad_medida_id, costo_por_unidad,
                        categoria, stock_minimo, ingrediente_id
                    ) VALUES (?, ?, ?, ?, ?,
                        (SELECT COALESCE(MAX(ingrediente_id), 0) + 1
                         FROM vanabby.ingrediente))
                    RETURNING ingrediente_id
                    """ : """
                    UPDATE vanabby.ingrediente
                    SET nombre = ?, unidad_medida_id = ?,
                        costo_por_unidad = ?, categoria = ?,
                        stock_minimo = ?
                    WHERE ingrediente_id = ?
                    RETURNING ingrediente_id
                    """;

                try (PreparedStatement p = c.prepareStatement(sql)) {
                    p.setString(1, datos.nombre());
                    p.setInt(2, datos.unidadMedidaId());
                    p.setBigDecimal(3, cero(datos.costoPorUnidad()));
                    p.setString(4, datos.categoria() == null
                        ? "Otros" : datos.categoria());
                    p.setBigDecimal(5, cero(datos.stockMinimo()));

                    if (!nuevo) p.setInt(6, id);

                    try (ResultSet r = p.executeQuery()) {
                        if (!r.next()) {
                            c.rollback();
                            return null;
                        }
                        id = r.getInt(1);
                    }
                }

                guardarExistencia(c, id, datos);

                Ingrediente resultado = consultar(c, id).getFirst();
                c.commit();

                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
