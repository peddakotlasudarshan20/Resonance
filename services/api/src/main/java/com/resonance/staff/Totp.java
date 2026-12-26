package com.resonance.staff;

import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** RFC 6238 time-based codes: SHA-1, six digits, 30 seconds, which is what every authenticator app supports. */
final class Totp {
    private static final String BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    private Totp() {}

    static byte[] newSecret() {
        byte[] b = new byte[20];
        new SecureRandom().nextBytes(b);
        return b;
    }

    static String code(byte[] secret, long step) {
        try {
            var mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(secret, "HmacSHA1"));
            byte[] h = mac.doFinal(ByteBuffer.allocate(8).putLong(step).array());
            int at = h[h.length - 1] & 0xf;
            return "%06d".formatted((ByteBuffer.wrap(h, at, 4).getInt() & 0x7fffffff) % 1_000_000);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Returns the matching step, allowing one step of clock drift, or -1. Steps up to lastUsed are spent. */
    static long match(byte[] secret, String code, long epochSecond, long lastUsed) {
        long now = epochSecond / 30;
        for (long step = now - 1; step <= now + 1; step++) {
            if (step > lastUsed && java.security.MessageDigest.isEqual(code(secret, step).getBytes(), code.getBytes())) return step;
        }
        return -1;
    }

    static String base32(byte[] data) {
        var sb = new StringBuilder();
        int buffer = 0, bits = 0;
        for (byte b : data) {
            buffer = (buffer << 8) | (b & 0xff);
            bits += 8;
            while (bits >= 5) sb.append(BASE32.charAt((buffer >> (bits -= 5)) & 31));
        }
        if (bits > 0) sb.append(BASE32.charAt((buffer << (5 - bits)) & 31));
        return sb.toString();
    }
}
