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

import static compras.CambiarEstado.cambiarEstado;

public class Cancelar {

    public static boolean cancelar(int id) throws SQLException {
        try (Connection c = Conexion.conectar()) {
            return cambiarEstado(c, id, 4);
        }
    }
}
