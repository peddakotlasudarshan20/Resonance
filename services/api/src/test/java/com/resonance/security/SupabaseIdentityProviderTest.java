package com.resonance.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import com.resonance.ApiTest;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/** The real token rules and SQL, against a copy of the few Supabase columns they read. */
class SupabaseIdentityProviderTest extends ApiTest {
    private static final String URL = "https://example.supabase.co";
    private final UUID user = UUID.randomUUID();
    private final UUID session = UUID.randomUUID();
    private final String email = user + "@example.org";
    private ECKey key;
    private SupabaseIdentityProvider provider;

    @BeforeEach
    void setUp() throws Exception {
        db.sql("create schema if not exists auth").update();
        db.sql("create table if not exists auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, phone text, phone_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz, is_sso_user boolean not null default false)").update();
        db.sql("create table if not exists auth.sessions (id uuid primary key, user_id uuid not null references auth.users on delete cascade, created_at timestamptz not null default now())").update();
        db.sql("insert into auth.users (id, email, email_confirmed_at) values (?, ?, now())").params(user, email).update();
        db.sql("insert into auth.sessions (id, user_id) values (?, ?)").params(session, user).update();
        key = new ECKeyGenerator(Curve.P_256).keyID("k").generate();
        var processor = new DefaultJWTProcessor<SecurityContext>();
        processor.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.ES256, new ImmutableJWKSet<>(new JWKSet(key.toPublicJWK()))));
        processor.setJWTClaimsSetVerifier((c, x) -> { });
        var decoder = new NimbusJwtDecoder(processor);
        decoder.setJwtValidator(SupabaseIdentityProvider.rules(URL));
        provider = new SupabaseIdentityProvider(decoder, db);
    }

    private JWTClaimsSet.Builder claims() {
        return new JWTClaimsSet.Builder().subject(user.toString()).claim("session_id", session.toString()).issuer(URL + "/auth/v1").audience("authenticated")
                .issueTime(new Date()).expirationTime(Date.from(Instant.now().plusSeconds(600)));
    }

    private String sign(JWTClaimsSet.Builder c, ECKey with) throws Exception {
        var t = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.ES256).keyID("k").build(), c.build());
        t.sign(new ECDSASigner(with));
        return t.serialize();
    }

    @Test
    void aGoodTokenGivesTheAccountAsTheDatabaseHasIt() throws Exception {
        // The claims a person can edit are ignored.
        var id = provider.verify(sign(claims().claim("email", "someone@else.org"), key));
        assertThat(id.uid()).isEqualTo(user.toString());
        assertThat(id.email()).isEqualTo(email);
        assertThat(id.emailVerified()).isTrue();
        assertThat(id.signedInAt()).isBetween(Instant.now().minusSeconds(60), Instant.now().plusSeconds(60));
        db.sql("update auth.users set email_confirmed_at = null where id = ?").param(user).update();
        assertThat(provider.verify(sign(claims(), key)).emailVerified()).isFalse();
    }

    @Test
    void aConfirmedPhoneNumberStandsInForAMissingAddress() throws Exception {
        db.sql("update auth.users set email = null, email_confirmed_at = null, phone = '919876543210' where id = ?").param(user).update();
        assertThat(provider.verify(sign(claims(), key)).email()).isEqualTo("+919876543210");
        assertThat(provider.verify(sign(claims(), key)).emailVerified()).isFalse();
        db.sql("update auth.users set phone_confirmed_at = now() where id = ?").param(user).update();
        assertThat(provider.verify(sign(claims(), key)).emailVerified()).isTrue();
        // With an address, only confirming the address counts.
        db.sql("update auth.users set email = ? where id = ?").params(email, user).update();
        assertThat(provider.verify(sign(claims(), key)).emailVerified()).isFalse();
    }

    @Test
    void anythingElseIsRefused() throws Exception {
        assertThat(provider.verify("nonsense")).isNull();
        assertThat(provider.verify(sign(claims(), new ECKeyGenerator(Curve.P_256).keyID("k").generate()))).isNull();
        assertThat(provider.verify(sign(claims().issuer("https://other.supabase.co/auth/v1"), key))).isNull();
        assertThat(provider.verify(sign(claims().audience("anon"), key))).isNull();
        assertThat(provider.verify(sign(claims().expirationTime(Date.from(Instant.now().minusSeconds(3600))), key))).isNull();
        assertThat(provider.verify(sign(claims().claim("session_id", null), key))).isNull();
        assertThat(provider.verify(sign(claims().claim("session_id", UUID.randomUUID().toString()), key))).isNull();
    }

    @Test
    void endingSessionsAndDeletingWorkAtOnce() throws Exception {
        String token = sign(claims(), key);
        assertThat(provider.findByEmail(email.toUpperCase()).uid()).isEqualTo(user.toString());
        provider.revokeSessions(user.toString());
        assertThat(provider.verify(token)).isNull();
        provider.delete(user.toString());
        provider.delete(user.toString()); // A retry finds nothing and is content.
        assertThat(provider.findByEmail(email)).isNull();
    }
}
