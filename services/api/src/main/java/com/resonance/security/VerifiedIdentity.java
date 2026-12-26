package com.resonance.security;

import java.time.Instant;

/** What a checked access token tells us. Nothing in it grants a permission. */
public record VerifiedIdentity(String uid, String email, boolean emailVerified, Instant signedInAt) {}
