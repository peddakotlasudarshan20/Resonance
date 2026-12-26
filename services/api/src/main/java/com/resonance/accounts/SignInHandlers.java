package com.resonance.accounts;

import com.resonance.outbox.OutboxHandler;
import com.resonance.security.IdentityProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SignInHandlers {
    public static final String DELETE = "DELETE_SIGN_IN";
    public static final String REVOKE = "END_SESSIONS";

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
