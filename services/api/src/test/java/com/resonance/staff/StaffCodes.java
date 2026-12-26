package com.resonance.staff;

import com.resonance.ApiTest;
import java.time.Clock;
import java.util.Map;

/** Plays the part of the authenticator app. */
public final class StaffCodes {
    private StaffCodes() {}

    public static void enrol(ApiTest.Person p, Clock clock) {
        p.staffSecret = p.post("/api/v1/staff/mfa/enrol", null).ok().text("secret");
        p.staffToken = p.post("/api/v1/staff/mfa/verify", Map.of("code", code(p.staffSecret, clock, 0))).ok().text("token");
    }

    public static String code(String base32, Clock clock, int stepOffset) {
        return Totp.code(decode(base32), clock.instant().getEpochSecond() / 30 + stepOffset);
    }

    static byte[] decode(String s) {
        var out = new java.io.ByteArrayOutputStream();
        int buffer = 0, bits = 0;
        for (char c : s.toCharArray()) {
            buffer = (buffer << 5) | "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c);
            bits += 5;
            if (bits >= 8) out.write(buffer >> (bits -= 8));
        }
        return out.toByteArray();
    }
}
