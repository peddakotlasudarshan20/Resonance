package com.resonance;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;
import org.springframework.scheduling.annotation.EnableScheduling;

// Firebase signs people in; without this Spring would invent a user and print a password for it.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@ConfigurationPropertiesScan
@EnableScheduling
public class ResonanceApplication {
    public static void main(String[] args) {
        // The PostgreSQL driver sends this zone when it connects, and Windows can name one the server refuses ("Asia/Calcutta").
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
        SpringApplication.run(ResonanceApplication.class, args);
    }
}
