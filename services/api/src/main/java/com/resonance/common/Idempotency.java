package com.resonance.common;

import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Makes a create safe to retry: the same member, operation and key always give the same resource. */
@Component
public class Idempotency {
    private final JdbcClient db;

    public Idempotency(JdbcClient db) { this.db = db; }

    @Transactional(propagation = Propagation.MANDATORY)
    public UUID once(UUID userId, String operation, String key, Supplier<UUID> create) {
        if (key == null || key.isBlank()) return create.get();
        if (key.length() > 100) throw ApiException.invalid("BAD_KEY", "Idempotency-Key is too long.");
        // Serialises two simultaneous sends of the same key for the length of the transaction.
        db.sql("select pg_advisory_xact_lock(hashtextextended(?, 0))").param(userId + operation + key).query().listOfRows();
        return db.sql("select resource_id from idempotency_key where user_id = ? and operation = ? and key = ?")
                .params(userId, operation, key).query(UUID.class).optional()
                .orElseGet(() -> {
                    UUID id = create.get();
                    db.sql("insert into idempotency_key (user_id, operation, key, resource_id) values (?, ?, ?, ?)")
                            .params(userId, operation, key, id).update();
                    return id;
                });
    }
}
