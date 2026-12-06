package compras.proveedores;

import java.sql.SQLException;

public class Registrar {
    public static Proveedor registrar(Proveedor datos)
        throws SQLException {
        return Guardar.guardar(0, datos);
    }
}
