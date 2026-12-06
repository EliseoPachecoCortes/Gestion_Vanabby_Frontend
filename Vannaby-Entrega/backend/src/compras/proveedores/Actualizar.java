package compras.proveedores;

import java.sql.SQLException;

public class Actualizar {
    public static Proveedor actualizar(int id, Proveedor datos)
        throws SQLException {
        return Guardar.guardar(id, datos);
    }
}
