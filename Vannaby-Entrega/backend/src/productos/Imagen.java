package productos;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;

public final class Imagen {
    private static final int MAXIMO = 5 * 1024 * 1024;
    private static final Path DIRECTORIO = Path.of("uploads", "productos").toAbsolutePath().normalize();
    private static final Pattern DATA_URL = Pattern.compile(
        "^data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]*={0,2})$");
    private static final Pattern NOMBRE = Pattern.compile(
        "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(?:jpg|png|webp)$",
        Pattern.CASE_INSENSITIVE);

    private Imagen() {}

    public record Guardada(Path archivo, String referencia) {}

    public static Guardada guardar(String dataUrl) throws IOException {
        if (dataUrl == null) return null;
        Matcher coincidencia = DATA_URL.matcher(dataUrl);
        if (!coincidencia.matches())
            throw new Validaciones.ErrorValidacion("La imagen debe ser una Data URL JPG, PNG o WebP válida");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(coincidencia.group(2));
        } catch (IllegalArgumentException error) {
            throw new Validaciones.ErrorValidacion("La imagen contiene Base64 inválido");
        }
        if (bytes.length > MAXIMO)
            throw new Validaciones.PeticionGrande("La imagen no debe superar 5242880 bytes");

        String mime = coincidencia.group(1);
        if (!firmaValida(mime, bytes))
            throw new Validaciones.ErrorValidacion("El contenido de la imagen no coincide con su formato");
        if (!"image/webp".equals(mime)) {
            BufferedImage imagen = ImageIO.read(new ByteArrayInputStream(bytes));
            if (imagen == null || imagen.getWidth() <= 0 || imagen.getHeight() <= 0)
                throw new Validaciones.ErrorValidacion("La imagen no se pudo decodificar");
        }

        String extension = switch (mime) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            default -> ".webp";
        };
        Files.createDirectories(DIRECTORIO);
        String nombre = UUID.randomUUID() + extension;
        Path archivo = DIRECTORIO.resolve(nombre).normalize();
        if (!DIRECTORIO.equals(archivo.getParent())) throw new IOException("Ruta de imagen inválida");
        Files.write(archivo, bytes);
        return new Guardada(archivo, "/api/productos/imagenes/" + nombre);
    }

    public static Path resolver(String nombre) {
        if (nombre == null || !NOMBRE.matcher(nombre).matches())
            throw new Validaciones.ErrorValidacion("El nombre de imagen no es válido");
        Path archivo = DIRECTORIO.resolve(nombre).normalize();
        if (!DIRECTORIO.equals(archivo.getParent()))
            throw new Validaciones.ErrorValidacion("El nombre de imagen no es válido");
        return archivo;
    }

    public static void eliminar(Guardada imagen) {
        if (imagen != null) eliminarArchivo(imagen.archivo());
    }

    public static void eliminarReferencia(String referencia) {
        String prefijo = "/api/productos/imagenes/";
        if (referencia == null || !referencia.startsWith(prefijo)) return;
        try { eliminarArchivo(resolver(referencia.substring(prefijo.length()))); }
        catch (Validaciones.ErrorValidacion ignorado) { }
    }

    private static void eliminarArchivo(Path archivo) {
        try { Files.deleteIfExists(archivo); }
        catch (IOException ignorado) { }
    }

    private static boolean firmaValida(String mime, byte[] b) {
        if ("image/jpeg".equals(mime))
            return b.length >= 3 && (b[0] & 255) == 255 && (b[1] & 255) == 216 && (b[2] & 255) == 255;
        if ("image/png".equals(mime)) {
            int[] firma = {137, 80, 78, 71, 13, 10, 26, 10};
            if (b.length < firma.length) return false;
            for (int i = 0; i < firma.length; i++) if ((b[i] & 255) != firma[i]) return false;
            return true;
        }
        return b.length >= 12 && ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP");
    }

    private static boolean ascii(byte[] bytes, int inicio, String texto) {
        for (int i = 0; i < texto.length(); i++)
            if ((char) bytes[inicio + i] != texto.charAt(i)) return false;
        return true;
    }
}
