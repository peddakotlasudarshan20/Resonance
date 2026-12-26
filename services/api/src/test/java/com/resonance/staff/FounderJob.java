package com.resonance.staff;

import com.resonance.common.AuditLog;
import com.resonance.common.ResonanceProperties;
import com.resonance.common.Time;
import com.resonance.security.IdentityProvider;
import java.time.Clock;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;

/** Builds the founder job by hand; in the application it exists only when PROVISION_FOUNDER=true. */
public final class FounderJob {
    private FounderJob() {}

    public static FounderProvisioning job(JdbcClient db, IdentityProvider identities, Clock clock, ConfigurableApplicationContext c) {
        return new FounderProvisioning(c.getBean(ResonanceProperties.class), identities, db, c.getBean(TransactionTemplate.class), new Time(clock), c.getBean(AuditLog.class), c);
    }

    public static String run(FounderProvisioning job, String email) { return job.provision(email); }
}
