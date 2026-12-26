package com.resonance.security;

/** The only door to Supabase Auth, so tests and any future provider can replace it. */
public interface IdentityProvider {
    /** Returns the identity, or null when the token is not valid. */
    VerifiedIdentity verify(String accessToken);

    void revokeSessions(String uid);

    void delete(String uid);

    /** Looks an existing account up by email; null when there is none. */
    VerifiedIdentity findByEmail(String email);
}
