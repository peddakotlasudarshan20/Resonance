package com.resonance.staff;

import com.resonance.common.ResonanceProperties;
import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/** AES-256-GCM for authenticator secrets. The member id is bound in, so a secret cannot be moved between rows. */
@Component
class SecretBox {
    private final SecretKeySpec key;

    SecretBox(ResonanceProperties p) {
        // Local development only: ResonanceProperties refuses a blank key anywhere else.
        byte[] k = p.mfaKey().isBlank() ? new byte[32] : Base64.getDecoder().decode(p.mfaKey());
        this.key = new SecretKeySpec(k, "AES");
    }

    String seal(byte[] plain, UUID owner) {
        byte[] iv = new byte[12];
        new SecureRandom().nextBytes(iv);
        byte[] sealed = run(Cipher.ENCRYPT_MODE, iv, plain, owner);
        return Base64.getEncoder().encodeToString(ByteBuffer.allocate(12 + sealed.length).put(iv).put(sealed).array());
    }

    byte[] open(String cipherText, UUID owner) {
        byte[] all = Base64.getDecoder().decode(cipherText);
        return run(Cipher.DECRYPT_MODE, java.util.Arrays.copyOf(all, 12), java.util.Arrays.copyOfRange(all, 12, all.length), owner);
    }

    private byte[] run(int mode, byte[] iv, byte[] data, UUID owner) {
        try {
            var c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(mode, key, new GCMParameterSpec(128, iv));
            c.updateAAD(owner.toString().getBytes());
            return c.doFinal(data);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Could not process an authenticator secret", e);
        }
    }
}
