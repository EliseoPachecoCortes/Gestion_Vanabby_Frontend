package clientes.gestion;

import database.Conexion;
import java.sql.*;
import java.util.NoSuchElementException;

public class Actualizar {

    public static void actualizar(int id, Datos d)
        throws SQLException {

        d.comprobar();

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                boolean actualizado = clientes.Actualizar.actualizar(
                    c, id, d.nombre().trim(),
                    Datos.texto(d.ap_paterno()),
                    Datos.texto(d.ap_materno()),
                    Datos.texto(d.telefono()),
                    Datos.texto(d.correo())
                );

                if (!actualizado)
                    throw new NoSuchElementException(
                        "Cliente no encontrado"
                    );

                GuardarDireccion.guardar(c, id, d);

                c.commit();

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
