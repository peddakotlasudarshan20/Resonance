package com.resonance.security;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.UserRecord;
import com.resonance.common.ResonanceProperties;
import java.io.IOException;
import java.time.Instant;
import org.springframework.stereotype.Component;

@Component
public class FirebaseIdentityProvider implements IdentityProvider {
    private final ResonanceProperties properties;
    private FirebaseAuth auth;

    public FirebaseIdentityProvider(ResonanceProperties properties) { this.properties = properties; }

    /** Created on first use, so the service starts, and its tests run, without Google credentials. */
    private synchronized FirebaseAuth auth() {
        if (auth == null) {
            try {
                // The Admin SDK reads FIREBASE_AUTH_EMULATOR_HOST itself; the emulator accepts any credential.
                var credentials = properties.emulated()
                        ? GoogleCredentials.create(new com.google.auth.oauth2.AccessToken("owner", null))
                        : GoogleCredentials.getApplicationDefault();
                auth = FirebaseAuth.getInstance(FirebaseApp.initializeApp(FirebaseOptions.builder()
                        .setProjectId(properties.firebaseProjectId()).setCredentials(credentials).build()));
            } catch (IOException e) {
                throw new IllegalStateException("Google credentials are not available", e);
            }
        }
        return auth;
    }

    @Override
    public VerifiedIdentity verify(String idToken) {
        try {
            // Revocation is checked against our own sessions_valid_after, which needs no network call.
            var t = auth().verifyIdToken(idToken);
            Object at = t.getClaims().get("auth_time");
            Instant signedIn = at instanceof Number n ? Instant.ofEpochSecond(n.longValue()) : Instant.EPOCH;
            return new VerifiedIdentity(t.getUid(), t.getEmail(), t.isEmailVerified(), signedIn);
        } catch (FirebaseAuthException | IllegalArgumentException e) {
            if (e instanceof FirebaseAuthException f && f.getAuthErrorCode() == AuthErrorCode.CERTIFICATE_FETCH_FAILED) {
                throw new IllegalStateException("Google's signing keys could not be fetched", e);
            }
            return null;
        }
    }

    @Override
    public void revokeSessions(String uid) {
        try {
            auth().revokeRefreshTokens(uid);
        } catch (FirebaseAuthException e) {
            ignoreMissing(e);
        }
    }

    @Override
    public void delete(String uid) {
        try {
            auth().deleteUser(uid);
        } catch (FirebaseAuthException e) {
            ignoreMissing(e);
        }
    }

    @Override
    public VerifiedIdentity findByEmail(String email) {
        try {
            UserRecord u = auth().getUserByEmail(email);
            return new VerifiedIdentity(u.getUid(), u.getEmail(), u.isEmailVerified(), Instant.EPOCH);
        } catch (FirebaseAuthException e) {
            ignoreMissing(e);
            return null;
        }
    }

    private static void ignoreMissing(FirebaseAuthException e) {
        if (e.getAuthErrorCode() != AuthErrorCode.USER_NOT_FOUND) throw new IllegalStateException("Firebase refused the call", e);
    }
}
