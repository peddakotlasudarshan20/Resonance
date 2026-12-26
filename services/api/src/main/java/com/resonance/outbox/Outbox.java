package com.resonance.outbox;

import com.resonance.common.Time;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Work for other systems (Supabase Auth, email) is saved with the change that caused it, sent right
 * after commit, and retried by a rare sweep. No polling: the service must be allowed to sleep.
 */
@Component
public class Outbox {
    private static final Logger log = LoggerFactory.getLogger(Outbox.class);

    record Queued(UUID id) {}
    record Row(UUID id, String type, String payload, int attempts) {}

    private final JdbcClient db;
    private final Time time;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final Map<String, OutboxHandler> handlers;

    public Outbox(JdbcClient db, Time time, ApplicationEventPublisher events,
                  PlatformTransactionManager manager, List<OutboxHandler> handlers) {
        this.db = db;
        this.time = time;
        this.events = events;
        this.tx = new TransactionTemplate(manager);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.handlers = handlers.stream().collect(Collectors.toMap(OutboxHandler::type, Function.identity()));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void send(String type, String payload) {
        if (!handlers.containsKey(type)) throw new IllegalArgumentException("No outbox handler for " + type);
        UUID id = UUID.randomUUID();
        var now = time.now();
        db.sql("insert into outbox_event (id, type, payload, next_attempt, created_at) values (?, ?, ?, ?, ?)")
                .params(id, type, payload, now, now).update();
        events.publishEvent(new Queued(id));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void afterCommit(Queued event) {
        try {
            deliver(event.id);
        } catch (RuntimeException e) {
            log.error("Outbox event {} could not be attempted; the sweep will retry it", event.id, e);
        }
    }

    @Scheduled(initialDelayString = "PT2M", fixedDelayString = "PT6H")
    public void sweep() {
        db.sql("select id from outbox_event where next_attempt <= ? order by next_attempt limit 100")
                .param(time.now()).query(UUID.class).list().forEach(this::deliver);
    }

    private void deliver(UUID id) {
        tx.executeWithoutResult(s -> {
            var row = db.sql("select id, type, payload, attempts from outbox_event where id = ? for update skip locked")
                    .param(id).query(Row.class).optional();
            if (row.isEmpty()) return;
            var e = row.get();
            try {
                handlers.get(e.type).handle(e.payload);
                db.sql("delete from outbox_event where id = ?").param(id).update();
            } catch (Exception ex) {
                log.warn("Outbox {} {} failed on attempt {}: {}", e.type, id, e.attempts + 1, ex.toString());
                db.sql("update outbox_event set attempts = attempts + 1, last_error = ?, next_attempt = ? where id = ?")
                        .params(ex.getClass().getSimpleName(), time.now().plusMinutes(Math.min(1440, 5L << Math.min(e.attempts, 8))), id)
                        .update();
            }
        });
    }
}
