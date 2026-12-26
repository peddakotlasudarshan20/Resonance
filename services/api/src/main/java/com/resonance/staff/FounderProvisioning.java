package com.resonance.staff;

import com.resonance.common.AuditLog;
import com.resonance.common.ResonanceProperties;
import com.resonance.common.Time;
import com.resonance.security.IdentityProvider;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** One-time server job. Works once: as soon as an owner exists it refuses to make another. */
@Component
@ConditionalOnProperty("resonance.provision-founder")
public class FounderProvisioning implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(FounderProvisioning.class);

    private final ResonanceProperties properties;
    private final IdentityProvider identities;
    private final JdbcClient db;
    private final TransactionTemplate tx;
    private final Time time;
    private final AuditLog audit;
    private final ConfigurableApplicationContext context;

    public FounderProvisioning(ResonanceProperties properties, IdentityProvider identities, JdbcClient db, TransactionTemplate tx, Time time, AuditLog audit, ConfigurableApplicationContext context) {
        this.properties = properties;
        this.identities = identities;
        this.db = db;
        this.tx = tx;
        this.time = time;
        this.audit = audit;
        this.context = context;
    }

    @Override
    public void run(ApplicationArguments args) {
        String problem = provision(properties.founderEmail());
        if (problem == null) log.info("The founder now holds the owner role.");
        else log.error("Founder not provisioned: {}", problem);
        System.exit(SpringApplication.exit(context, () -> problem == null ? 0 : 1));
    }

    /** Returns what is wrong, or null when it worked. */
    String provision(String email) {
        if (email.isBlank()) return "FOUNDER_EMAIL is not set.";
        var identity = identities.findByEmail(email);
        if (identity == null) return "no account uses that address. Sign up on the site first.";
        if (!identity.emailVerified()) return "the address has not been confirmed yet.";
        return tx.execute(s -> {
            db.sql("select pg_advisory_xact_lock(727002)").query().listOfRows();
            if (!db.sql("select 1 from user_platform_role where role_code = 'PLATFORM_OWNER'").query().listOfRows().isEmpty()) return "an owner already exists.";
            UUID user = db.sql("select id from app_user where firebase_uid = ?").param(identity.uid()).query(UUID.class).optional().orElse(null);
            if (user == null) return "sign-up was not finished. Sign in on the site and complete it first.";
            db.sql("insert into user_platform_role (user_id, role_code, granted_at) values (?, 'PLATFORM_OWNER', ?)").params(user, time.now()).update();
            audit.record(null, "FOUNDER_PROVISIONED", "USER", user, "One-time server script", "");
            return null;
        });
    }
}
