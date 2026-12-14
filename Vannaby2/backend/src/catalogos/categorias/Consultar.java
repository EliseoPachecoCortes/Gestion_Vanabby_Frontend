package catalogos.categorias;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public final class Consultar {
    private Consultar() {}

    public static List<Categoria> todas() throws SQLException {
        List<Categoria> categorias = new ArrayList<>();
        try (Connection conexion = Conexion.conectar();
             PreparedStatement consulta = conexion.prepareStatement("""
                 SELECT categoria_id, nombre_categoria
                 FROM categoria
                 ORDER BY nombre_categoria, categoria_id
                 """);
             ResultSet filas = consulta.executeQuery()) {
            while (filas.next()) {
                categorias.add(new Categoria(
                    filas.getInt("categoria_id"),
                    filas.getString("nombre_categoria")
                ));
            }
        }
        return categorias;
    }
}
