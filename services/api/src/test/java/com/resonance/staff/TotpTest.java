package com.resonance.staff;

import static org.assertj.core.api.Assertions.assertThat;

import com.resonance.common.ResonanceProperties;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class TotpTest {
    private static final byte[] RFC_SECRET = "12345678901234567890".getBytes();

    @Test
    void matchesThePublishedRfc6238Vectors() {
        assertThat(Totp.code(RFC_SECRET, 59 / 30)).isEqualTo("287082");
        assertThat(Totp.code(RFC_SECRET, 1111111109L / 30)).isEqualTo("081804");
        assertThat(Totp.code(RFC_SECRET, 20000000000L / 30)).isEqualTo("353130");
    }

    @Test
    void aCodeWorksOnceAndOnlyNearItsTime() {
        long now = 1111111109L, step = now / 30;
        assertThat(Totp.match(RFC_SECRET, "081804", now, 0)).isEqualTo(step);
        assertThat(Totp.match(RFC_SECRET, "081804", now, step)).isEqualTo(-1);
        assertThat(Totp.match(RFC_SECRET, "081804", now + 90, 0)).isEqualTo(-1);
    }

    @Test
    void base32MatchesTheStandard() {
        assertThat(Totp.base32(RFC_SECRET)).isEqualTo("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
        assertThat(StaffCodes.decode(Totp.base32(RFC_SECRET))).isEqualTo(RFC_SECRET);
    }

    @Test
    void aSealedSecretOpensOnlyForItsOwner() {
        var box = new SecretBox(new ResonanceProperties("local", "", "", "", "off", "", "", "", false));
        UUID owner = UUID.randomUUID();
        String sealed = box.seal(RFC_SECRET, owner);
        assertThat(box.open(sealed, owner)).isEqualTo(RFC_SECRET);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> box.open(sealed, UUID.randomUUID())).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void aDeployedServiceRefusesDevelopmentSettings() {
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> new ResonanceProperties("production", "", "http://insecure.example", "", "off", "", "", "", false))
                .hasMessageContaining("SUPABASE_URL");
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> new ResonanceProperties("staging", "", "https://x.supabase.co", "", "off", "", "", "", false))
                .hasMessageContaining("MFA_ENCRYPTION_KEY");
    }
}
