package productos;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;
import com.google.gson.JsonSyntaxException;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;

public final class Validaciones {
    private static final int MAXIMO_JSON = 7 * 1024 * 1024;
    private static final BigDecimal PRECIO_MAXIMO = new BigDecimal("9999999.99");
    private static final int ENTERO_MAXIMO = 1_000_000;
    private static final String SKU = "[A-Za-z0-9_-]{1,30}";
    private static final String NOMBRE = "[\\p{L}\\p{M}0-9 .,'’()&/#+%\\-]+";
    private static final String DESCRIPCION = "[\\p{L}\\p{M}\\p{N}\\p{P}\\p{S} \\r\\n]+";

    private Validaciones() {}

    public static DatosProducto leerProducto(HttpServletRequest peticion) throws IOException {
        JsonObject json = leerObjeto(peticion);
        String sku = texto(json, "sku");
        if (!sku.matches(SKU))
            throw new ErrorValidacion("El SKU admite hasta 30 caracteres: letras, números, guiones y guiones bajos");

        String nombre = texto(json, "nombre");
        if (!textoLimpio(nombre) || nombre.length() > 150 ||
            !nombre.matches(NOMBRE) || !nombre.matches(".*\\p{L}.*"))
            throw new ErrorValidacion("El nombre del producto es obligatorio, debe ser válido y no superar 150 caracteres");

        String descripcion = texto(json, "descripcion");
        if (!textoLimpio(descripcion) || descripcion.length() > 500 ||
            !descripcion.matches(DESCRIPCION) ||
            !descripcion.matches("(?s).*[\\p{L}\\p{N}].*"))
            throw new ErrorValidacion("La descripción es obligatoria, debe ser válida y no superar 500 caracteres");

        int categoriaId = entero(json, "categoriaId", 1, Integer.MAX_VALUE,
            "La categoría no es válida");
        BigDecimal precio = decimal(json, "precio");
        if (precio.signum() < 0 || precio.compareTo(PRECIO_MAXIMO) > 0 || precio.scale() > 2)
            throw new ErrorValidacion("El precio debe estar entre 0 y 9999999.99 y tener hasta dos decimales");
        int tiempo = entero(json, "tiempoPreparacionMin", 0, ENTERO_MAXIMO,
            "El tiempo de preparación debe ser un número entero entre 0 y 1000000");
        int disponible = entero(json, "stockDisponible", 0, ENTERO_MAXIMO,
            "El stock disponible debe ser un número entero entre 0 y 1000000");
        int minimo = entero(json, "stockMinimo", 0, ENTERO_MAXIMO,
            "El stock mínimo debe ser un número entero entre 0 y 1000000");
        String imagen = textoOpcional(json, "imagenBase64");
        return new DatosProducto(sku, nombre, descripcion, categoriaId, precio,
            tiempo, disponible, minimo, imagen);
    }

    public static Inventario.DatosStock leerStock(HttpServletRequest peticion) throws IOException {
        JsonObject json = leerObjeto(peticion);
        int productoId = entero(json, "productoId", 1, Integer.MAX_VALUE,
            "El identificador del producto no es válido");
        int disponible = entero(json, "stockDisponible", 0, ENTERO_MAXIMO,
            "El stock disponible debe ser un número entero entre 0 y 1000000");
        int minimo = entero(json, "stockMinimo", 0, ENTERO_MAXIMO,
            "El stock mínimo debe ser un número entero entre 0 y 1000000");
        return new Inventario.DatosStock(productoId, disponible, minimo);
    }

    public static int leerId(String pathInfo) {
        if (pathInfo == null || !pathInfo.matches("/[1-9][0-9]*"))
            throw new ErrorValidacion("El identificador del producto no es válido");
        try {
            return Integer.parseInt(pathInfo.substring(1));
        } catch (NumberFormatException error) {
            throw new ErrorValidacion("El identificador del producto no es válido");
        }
    }

    private static JsonObject leerObjeto(HttpServletRequest peticion) throws IOException {
        long longitud = peticion.getContentLengthLong();
        if (longitud > MAXIMO_JSON) throw new PeticionGrande("La petición supera el máximo de 7 MiB");
        byte[] cuerpo = peticion.getInputStream().readNBytes(MAXIMO_JSON + 1);
        if (cuerpo.length > MAXIMO_JSON) throw new PeticionGrande("La petición supera el máximo de 7 MiB");
        try {
            JsonElement elemento = JsonParser.parseString(new String(cuerpo, StandardCharsets.UTF_8));
            if (!elemento.isJsonObject()) throw new ErrorValidacion("El cuerpo JSON no es válido");
            return elemento.getAsJsonObject();
        } catch (JsonSyntaxException error) {
            throw new ErrorValidacion("El cuerpo JSON no es válido");
        }
    }

    private static String texto(JsonObject json, String campo) {
        JsonElement elemento = json.get(campo);
        if (elemento == null || elemento.isJsonNull() || !elemento.isJsonPrimitive() ||
            !elemento.getAsJsonPrimitive().isString())
            throw new ErrorValidacion("El campo " + campo + " debe ser texto");
        return elemento.getAsString();
    }

    private static String textoOpcional(JsonObject json, String campo) {
        JsonElement elemento = json.get(campo);
        if (elemento == null || elemento.isJsonNull()) return null;
        if (!elemento.isJsonPrimitive() || !elemento.getAsJsonPrimitive().isString())
            throw new ErrorValidacion("El campo " + campo + " debe ser texto");
        return elemento.getAsString();
    }

    private static int entero(JsonObject json, String campo, int minimo, int maximo, String mensaje) {
        JsonPrimitive numero = numero(json, campo, mensaje);
        String literal = numero.getAsString();
        if (!literal.matches("0|[1-9][0-9]*")) throw new ErrorValidacion(mensaje);
        try {
            long valor = Long.parseLong(literal);
            if (valor < minimo || valor > maximo) throw new ErrorValidacion(mensaje);
            return (int) valor;
        } catch (NumberFormatException error) {
            throw new ErrorValidacion(mensaje);
        }
    }

    private static BigDecimal decimal(JsonObject json, String campo) {
        String mensaje = "El precio debe ser un número entre 0 y 9999999.99, sin notación científica y con hasta dos decimales";
        JsonPrimitive numero = numero(json, campo, mensaje);
        String literal = numero.getAsString();
        if (!literal.matches("(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?")) throw new ErrorValidacion(mensaje);
        try {
            return new BigDecimal(literal);
        } catch (NumberFormatException error) {
            throw new ErrorValidacion(mensaje);
        }
    }

    private static JsonPrimitive numero(JsonObject json, String campo, String mensaje) {
        JsonElement elemento = json.get(campo);
        if (elemento == null || elemento.isJsonNull() || !elemento.isJsonPrimitive())
            throw new ErrorValidacion(mensaje);
        JsonPrimitive primitivo = elemento.getAsJsonPrimitive();
        if (!primitivo.isNumber()) throw new ErrorValidacion(mensaje);
        return primitivo;
    }

    private static boolean textoLimpio(String valor) {
        return valor != null && !valor.isBlank() &&
            !valor.matches("^\\s|(?s).*\\s$|(?s).* {2,}.*|(?s).*\\t.*");
    }

    public static final class ErrorValidacion extends RuntimeException {
        public ErrorValidacion(String mensaje) { super(mensaje); }
    }

    public static final class NoEncontrado extends RuntimeException {
        public NoEncontrado(String mensaje) { super(mensaje); }
    }

    public static final class Conflicto extends RuntimeException {
        public Conflicto(String mensaje) { super(mensaje); }
    }

    public static final class PeticionGrande extends RuntimeException {
        public PeticionGrande(String mensaje) { super(mensaje); }
    }
}
