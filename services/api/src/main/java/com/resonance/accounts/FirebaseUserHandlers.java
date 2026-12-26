package com.resonance.accounts;

import com.resonance.outbox.OutboxHandler;
import com.resonance.security.IdentityProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FirebaseUserHandlers {
    public static final String DELETE = "FIREBASE_DELETE_USER";
    public static final String REVOKE = "FIREBASE_REVOKE_SESSIONS";

    @FunctionalInterface
    interface Action { void run(String payload); }

    @Bean OutboxHandler deleteUser(IdentityProvider p) { return handler(DELETE, p::delete); }
    @Bean OutboxHandler revokeSessions(IdentityProvider p) { return handler(REVOKE, p::revokeSessions); }

    private static OutboxHandler handler(String type, Action action) {
        return new OutboxHandler() {
            @Override public String type() { return type; }
            @Override public void handle(String payload) { action.run(payload); }
        };
    }
}
