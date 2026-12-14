package empleados;

import com.google.gson.Gson;
import java.util.Map;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.security.GeneralSecurityException;
import java.time.Instant;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class Token {

    private static final byte[] SECRETO = new byte[32];

    static {
        new SecureRandom().nextBytes(SECRETO);
    }

    public static String generar(Autenticar.Usuario usuario)
            throws GeneralSecurityException {

        Gson gson = new Gson();
        long ahora = Instant.now().getEpochSecond();

        String cabecera = codificar(
            gson.toJson(Map.of(
                "alg", "HS256",
                "typ", "JWT"
            ))
        );

        String contenido = codificar(
            gson.toJson(Map.of(
                "iss", "vannaby-java",
                "sub", String.valueOf(usuario.id()),
                "rol", usuario.id_rol(),
                "iat", ahora,
                "exp", ahora + 1800
            ))
        );

        String datos = cabecera + "." + contenido;

        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRETO, "HmacSHA256"));

        String firma = Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString(
                mac.doFinal(datos.getBytes(StandardCharsets.UTF_8))
            );

        return datos + "." + firma;
    }

    private static String codificar(String texto) {
        return Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString(texto.getBytes(StandardCharsets.UTF_8));
    }

    public static int identificar(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer "))
            return 0;

        try {
            String[] partes = authorization.substring(7).split("\\.");

            if (partes.length != 3) return 0;

            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(SECRETO, "HmacSHA256"));

            byte[] firma = mac.doFinal(
                (partes[0] + "." + partes[1])
                    .getBytes(StandardCharsets.UTF_8)
            );

            if (!java.security.MessageDigest.isEqual(
                firma, Base64.getUrlDecoder().decode(partes[2])
            )) return 0;

            String contenido = new String(
                Base64.getUrlDecoder().decode(partes[1]),
                StandardCharsets.UTF_8
            );

            var datos = com.google.gson.JsonParser
                .parseString(contenido).getAsJsonObject();

            if (!"vannaby-java".equals(datos.get("iss").getAsString()))
                return 0;

            if (datos.get("exp").getAsLong() <=
                Instant.now().getEpochSecond())
                return 0;

            return datos.get("sub").getAsInt();

        } catch (GeneralSecurityException | RuntimeException e) {
            return 0;
        }
    }

}
