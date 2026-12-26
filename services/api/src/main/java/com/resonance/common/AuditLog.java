package com.resonance.common;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Append-only record of privileged actions. Each entry hashes the one before it, so an edit made
 * behind the application's back breaks the chain; database triggers refuse updates and deletes.
 */
@Component
public class AuditLog {
    private static final String GENESIS = "0".repeat(64);

    public record Entry(long id, OffsetDateTime occurredAt, UUID actorId, String action, String targetType,
                        String targetId, String reason, String detail, String prevHash, String hash) {}

    private final JdbcClient db;
    private final Time time;

    public AuditLog(JdbcClient db, Time time) {
        this.db = db;
        this.time = time;
    }

    /** Runs inside the action's own transaction: no action without its record, and the reverse. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(UUID actor, String action, String targetType, Object targetId, String reason, String detail) {
        db.sql("select pg_advisory_xact_lock(727001)").query().listOfRows();
        var last = db.sql("select * from audit_log order by id desc limit 1").query(Entry.class).optional();
        long id = last.map(Entry::id).orElse(0L) + 1;
        String prev = last.map(Entry::hash).orElse(GENESIS);
        OffsetDateTime at = time.now();
        String why = reason == null ? "" : reason;
        String hash = hash(id, at, actor, action, targetType, targetId.toString(), why, detail, prev);
        db.sql("insert into audit_log values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(java.util.Arrays.asList(id, at, actor, action, targetType, targetId.toString(), why, detail, prev, hash))
                .update();
    }

    public List<Entry> page(int page) {
        return db.sql("select * from audit_log order by id desc limit ? offset ?")
                .params(Page.SIZE + 1, Page.offset(page)).query(Entry.class).list();
    }

    /** Returns the id of the first entry that does not fit the chain, or null when it is intact. */
    @Transactional(readOnly = true)
    public Long firstBrokenEntry() {
        String prev = GENESIS;
        long expected = 1;
        while (true) {
            var batch = db.sql("select * from audit_log where id >= ? order by id limit 1000")
                    .param(expected).query(Entry.class).list();
            if (batch.isEmpty()) return null;
            for (Entry e : batch) {
                String hash = hash(e.id, e.occurredAt, e.actorId, e.action, e.targetType, e.targetId, e.reason, e.detail, prev);
                if (e.id != expected || !e.prevHash.equals(prev) || !e.hash.equals(hash)) return e.id;
                prev = e.hash;
                expected++;
            }
        }
    }

    private static String hash(long id, OffsetDateTime at, UUID actor, String... rest) {
        var sb = new StringBuilder();
        // Length prefixes stop two different entries from producing the same text.
        for (String part : java.util.stream.Stream.concat(
                java.util.stream.Stream.of(Long.toString(id), at.withOffsetSameInstant(ZoneOffset.UTC).toInstant().toString(), String.valueOf(actor)),
                java.util.Arrays.stream(rest)).toList()) {
            sb.append(part.length()).append(':').append(part);
        }
        return Tokens.sha256(sb.toString());
    }
}
