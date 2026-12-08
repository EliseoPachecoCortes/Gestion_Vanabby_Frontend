package almacen;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static almacen.Guardar.guardar;

public class Actualizar {

    public static Ingrediente actualizar(int id, Ingrediente datos)
        throws SQLException {
        return guardar(id, datos);
    }
}
