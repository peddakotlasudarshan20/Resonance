package com.resonance.security;

import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

/** Who is calling, loaded fresh from PostgreSQL on every request so a removed role stops working at once. */
public record Caller(VerifiedIdentity identity, Account account, StaffSession staffSession) {
    public record Account(UUID id, String displayName, String email, String status, Set<String> roles, Set<String> permissions, int rank) {
        public boolean staff() { return !roles.isEmpty(); }
    }
    public record StaffSession(OffsetDateTime verifiedAt) {}
}
