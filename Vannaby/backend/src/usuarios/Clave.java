package usuarios;

import java.security.SecureRandom;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class Clave {

    public static String generar(String clave)
        throws GeneralSecurityException {

        int iteraciones = 600000;
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);

        PBEKeySpec spec = new PBEKeySpec(
            clave.toCharArray(), salt, iteraciones, 256
        );

        try {
            byte[] hash = SecretKeyFactory
                .getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();

            return "pbkdf2$" + iteraciones + "$" +
                HexFormat.of().formatHex(salt) + "$" +
                HexFormat.of().formatHex(hash);

        } finally {
            spec.clearPassword();
        }
    }
}
