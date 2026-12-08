package catalogos.codigospostales;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public final class Consultar {

    public record Domicilio(
        String cp, String colonia, String municipio,
        String estado, String ciudad
    ) {}

    public static List<Domicilio> buscar(String cp) throws SQLException {
        List<Domicilio> resultados = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT DISTINCT cp, colonia, municipio, estado, ciudad
                 FROM vanabby.codigo_postal
                 WHERE cp = ?
                 ORDER BY colonia
                 """)) {

            p.setString(1, cp);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    resultados.add(new Domicilio(
                        r.getString("cp"),
                        r.getString("colonia"),
                        r.getString("municipio"),
                        r.getString("estado"),
                        r.getString("ciudad")
                    ));
                }
            }
        }

        return resultados;
    }
}
