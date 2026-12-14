package almacen;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static almacen.Guardar.guardar;

public class Registrar {

    public static Ingrediente registrar(Ingrediente datos)
        throws SQLException {
        return guardar(null, datos);
    }
}
