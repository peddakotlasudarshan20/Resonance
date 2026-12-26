package com.resonance.security;

/** The only door to Firebase Authentication, so tests and any future provider can replace it. */
public interface IdentityProvider {
    /** Returns the identity, or null when the token is not valid. */
    VerifiedIdentity verify(String idToken);

    void revokeSessions(String uid);

    void delete(String uid);

    /** Looks an existing account up by email; null when there is none. */
    VerifiedIdentity findByEmail(String email);
}
