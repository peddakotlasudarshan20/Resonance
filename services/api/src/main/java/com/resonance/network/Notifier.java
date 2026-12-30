package com.resonance.network;

import static com.resonance.network.NetworkDtos.*;

import com.resonance.common.Time;
import com.resonance.security.Access;
import java.util.Arrays;
import java.util.Collection;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Tells people what happened, inside the transaction in which it happened: no notice about something that was undone. */
@Service
public class Notifier {
    static final int SHOWN = 60;
    static final int DAYS_KEPT = 90;

    private final Access access;
    private final JdbcClient db;
    private final Time time;

    public Notifier(Access access, JdbcClient db, Time time) {
        this.access = access;
        this.db = db;
        this.time = time;
    }

    /** Never to the person who did it, never between people who blocked each other, and the same unread notice only once. */
    @Transactional
    public void tell(Collection<UUID> people, String kind, UUID actor, String subject, String path) {
        var now = time.now();
        for (UUID user : new java.util.LinkedHashSet<>(people)) {
            if (user.equals(actor)) continue;
            db.sql("""
                    insert into notice (id, user_id, kind, actor_id, subject, path, created_at)
                    select ?::uuid, ?::uuid, ?::text, ?::uuid, ?::text, ?::text, ?::timestamptz
                    where not exists (select 1 from user_block b where (b.user_id = ?::uuid and b.blocked_id = ?::uuid) or (b.user_id = ?::uuid and b.blocked_id = ?::uuid))
                      and not exists (select 1 from notice n where n.user_id = ?::uuid and n.kind = ?::text and n.path = ?::text and n.actor_id is not distinct from ?::uuid and n.read_at is null)""")
                    .params(Arrays.asList(UUID.randomUUID(), user, kind, actor, subject, path, now, user, actor, actor, user, user, kind, path, actor)).update();
        }
    }

    @Transactional(readOnly = true)
    public Notices mine() {
        var me = access.member().id();
        var items = db.sql("""
                select n.id, n.kind, a.display_name as actor_name, n.subject, n.path, n.read_at is not null as "read", n.created_at
                from notice n left join app_user a on a.id = n.actor_id where n.user_id = ? order by n.created_at desc, n.id limit ?""")
                .params(me, SHOWN).query(Notice.class).list();
        return new Notices(db.sql("select count(*) from notice where user_id = ? and read_at is null").param(me).query(Integer.class).single(), items);
    }

    /** Reading is also when old ones are cleared away. */
    @Transactional
    public void readAll() {
        var me = access.member().id();
        var now = time.now();
        db.sql("update notice set read_at = ? where user_id = ? and read_at is null").params(now, me).update();
        db.sql("delete from notice where user_id = ? and created_at < ?").params(me, now.minusDays(DAYS_KEPT)).update();
    }
}
