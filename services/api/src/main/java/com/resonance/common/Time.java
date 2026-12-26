package com.resonance.common;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.stereotype.Component;

@Component
public class Time {
    private final Clock clock;

    public Time(Clock clock) { this.clock = clock; }

    /** Truncated to what PostgreSQL stores, so a value reads back exactly as written. */
    public OffsetDateTime now() {
        return OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    @Configuration
    static class ClockConfig {
        @Bean Clock clock() { return Clock.systemUTC(); }
    }
}
