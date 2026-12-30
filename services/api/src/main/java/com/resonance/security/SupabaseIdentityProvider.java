package com.resonance.security;

import com.resonance.common.ResonanceProperties;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Checks the token's signature with the project's public keys, then reads the account and session from Supabase's own
 * tables, which share our database. So a deleted account or an ended session stops working at once, whether an address
 * is confirmed never comes from a claim, and this service needs no Supabase secret key.
 * Someone who joined by phone has no email address: the confirmed number stands in its place.
 */
@Component
public class SupabaseIdentityProvider implements IdentityProvider {
    private final JwtDecoder decoder;
    private final JdbcClient db;

    @Autowired
    public SupabaseIdentityProvider(ResonanceProperties properties, JdbcClient db) { this(decoder(properties.supabaseUrl()), db); }

    SupabaseIdentityProvider(JwtDecoder decoder, JdbcClient db) {
        this.decoder = decoder;
        this.db = db;
    }

    /** The keys are fetched on first use and cached. */
    private static JwtDecoder decoder(String url) {
        var d = NimbusJwtDecoder.withJwkSetUri(url + "/auth/v1/.well-known/jwks.json").jwsAlgorithm(SignatureAlgorithm.ES256).build();
        d.setJwtValidator(rules(url));
        return d;
    }

    static DelegatingOAuth2TokenValidator<Jwt> rules(String url) {
        return new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(url + "/auth/v1"),
                new JwtClaimValidator<List<String>>("aud", aud -> aud != null && aud.contains("authenticated")));
    }

    @Override
    public VerifiedIdentity verify(String accessToken) {
        UUID user;
        UUID session;
        try {
            var t = decoder.decode(accessToken);
            user = UUID.fromString(String.valueOf(t.getSubject()));
            session = UUID.fromString(String.valueOf(t.getClaimAsString("session_id")));
        } catch (BadJwtException | IllegalArgumentException e) {
            return null; // Any other failure means the keys could not be fetched, and must not look like a bad token.
        }
        return db.sql("""
                select u.id, coalesce(nullif(u.email, ''), '+' || nullif(ltrim(u.phone, '+'), '')) as email,
                       case when nullif(u.email, '') is null then u.phone_confirmed_at else u.email_confirmed_at end is not null as confirmed, s.created_at as signed_in
                from auth.users u join auth.sessions s on s.user_id = u.id
                where u.id = ? and s.id = ? and u.deleted_at is null and (u.banned_until is null or u.banned_until < now())""")
                .params(user, session).query(SupabaseIdentityProvider::identity).optional().orElse(null);
    }

    @Override
    public void revokeSessions(String uid) { db.sql("delete from auth.sessions where user_id = ?").param(UUID.fromString(uid)).update(); }

    @Override
    public void delete(String uid) { db.sql("delete from auth.users where id = ?").param(UUID.fromString(uid)).update(); }

    @Override
    public VerifiedIdentity findByEmail(String email) {
        return db.sql("select id, email, email_confirmed_at is not null as confirmed, null::timestamptz as signed_in from auth.users where email = lower(?) and deleted_at is null and not is_sso_user")
                .param(email.strip()).query(SupabaseIdentityProvider::identity).optional().orElse(null);
    }

    private static VerifiedIdentity identity(ResultSet r, int row) throws SQLException {
        var at = r.getObject("signed_in", OffsetDateTime.class);
        String email = r.getString("email");
        return new VerifiedIdentity(r.getString("id"), email == null || email.isBlank() ? null : email, r.getBoolean("confirmed"), at == null ? Instant.EPOCH : at.toInstant());
    }
}
