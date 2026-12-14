package compras;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.HashSet;


public class CambiarEstado {

    static boolean cambiarEstado(
        Connection c, int id, int estado
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.compra
            SET estado_compra_id = ?
            WHERE compra_id = ? AND estado_compra_id = 1
            """)) {

            p.setInt(1, estado);
            p.setInt(2, id);

            return p.executeUpdate() > 0;
        }
    }
}
