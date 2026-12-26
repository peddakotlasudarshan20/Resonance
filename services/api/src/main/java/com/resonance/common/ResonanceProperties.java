package com.resonance.common;

import java.util.Base64;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("resonance")
public record ResonanceProperties(
        String environment,
        String webOrigin,
        String firebaseProjectId,
        String firebaseProjectNumber,
        String authEmulatorHost,
        String appCheck,
        String mfaKey,
        String mailFrom,
        String founderEmail,
        boolean provisionFounder) {

    /** A deployed service with a development setting is a security hole, so it refuses to start. */
    public ResonanceProperties {
        if (!java.util.Set.of("local", "staging", "production").contains(environment)) {
            throw new IllegalStateException("RESONANCE_ENV must be local, staging or production");
        }
        boolean local = environment.equals("local");
        if (!local && !authEmulatorHost.isBlank()) {
            throw new IllegalStateException("FIREBASE_AUTH_EMULATOR_HOST is only allowed when RESONANCE_ENV=local");
        }
        if (mfaKey.isBlank()) {
            if (!local) throw new IllegalStateException("MFA_ENCRYPTION_KEY is required outside local development");
        } else if (Base64.getDecoder().decode(mfaKey).length != 32) {
            throw new IllegalStateException("MFA_ENCRYPTION_KEY must be 32 bytes, base64 encoded");
        }
        if (!java.util.Set.of("off", "monitor", "enforce").contains(appCheck)) {
            throw new IllegalStateException("APP_CHECK_MODE must be off, monitor or enforce");
        }
        if (!appCheck.equals("off") && firebaseProjectNumber.isBlank()) {
            throw new IllegalStateException("FIREBASE_PROJECT_NUMBER is required when App Check is on");
        }
    }

    public boolean local() {
        return environment.equals("local");
    }

    public boolean emulated() {
        return !authEmulatorHost.isBlank();
    }
}
