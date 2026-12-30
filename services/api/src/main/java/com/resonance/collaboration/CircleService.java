package com.resonance.collaboration;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.network.Notifier;
import com.resonance.security.Access;
import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Finds three people who can only help each other all together: the first gives to the second, the second to the third, and
 * the third to the first. Where two of them could swap directly, the ordinary suggestions already say so.
 */
@Service
public class CircleService {
    static final int SHOWN = 6;
    static final int MOST_STARTED = 5;
    static final int DAYS_OPEN = 14;
    static final int DAYS_AFTER_END = 30;
    /** How many people on each side are considered, the most recently active first. Keeps the search small however many members there are. */
    static final int CONSIDERED = 200;

    public record CircleInput(@NotNull UUID secondId, @NotNull UUID thirdId) {}
    /** In giving order, the reader first: each gives {@code skill} to the next, and the last gives to the reader. */
    public record Seat(@NotNull UUID id, @NotNull String name, @NotNull String headline, @NotNull String skill, boolean joined) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CircleView(UUID id, @NotNull String status, @NotNull List<Seat> seats, UUID workspaceId, OffsetDateTime createdAt) {}
    public record Circles(@NotNull List<CircleView> open, @NotNull List<CircleView> suggested) {}

    record Found(UUID secondId, UUID thirdId, UUID mySkill, UUID secondSkill, UUID thirdSkill, String myName, String myHeadline, String mySkillName,
                 String secondName, String secondHeadline, String secondSkillName, String thirdName, String thirdHeadline, String thirdSkillName) {}
    record Row(UUID id, String status, UUID workspaceId, OffsetDateTime createdAt, int seat, UUID userId, String name, String headline, String skill, OffsetDateTime joinedAt) {}
    record State(String status, OffsetDateTime createdAt) {}

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final Notifier notifier;

    public CircleService(Access access, JdbcClient db, Time time, Notifier notifier) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.notifier = notifier;
    }

    /** People who chose to be found, whose skills other members may see. */
    private static final String REACHABLE = """
            u.status = 'ACTIVE' and u.onboarded_at is not null and p.discoverable and p.visibility in ('PUBLIC', 'MEMBERS')
            and coalesce(v.visibility, 'MEMBERS') in ('PUBLIC', 'MEMBERS')""";

    private static final String SEARCH = """
            with mine as (select skill_id, kind from user_skill where user_id = :me),
            side as (
              select k.user_id, k.kind, max(u.last_seen_at) as seen
              from mine m join user_skill k on k.skill_id = m.skill_id and k.kind <> m.kind and k.user_id <> :me
              join app_user u on u.id = k.user_id join profile p on p.user_id = u.id
              left join profile_section_visibility v on v.user_id = u.id and v.section = 'SKILLS'
              where\s""" + REACHABLE + """
                and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))
              group by k.user_id, k.kind
            ),
            -- Someone who both needs me and can help me is a direct match, and belongs in the ordinary suggestions.
            single as (select user_id, min(kind) as kind, max(seen) as seen from side group by user_id having count(*) = 1),
            second as (select user_id from single where kind = 'NEEDS' and (:second::uuid is null or user_id = :second::uuid) order by seen desc nulls last, user_id limit :considered),
            third as (select user_id from single where kind = 'OFFERS' and (:third::uuid is null or user_id = :third::uuid) order by seen desc nulls last, user_id limit :considered),
            ring as (
              select s.user_id as second_id, t.user_id as third_id, (array_agg(g.skill_id order by g.skill_id))[1] as second_skill
              from second s join user_skill g on g.user_id = s.user_id and g.kind = 'OFFERS'
              join user_skill n on n.skill_id = g.skill_id and n.kind = 'NEEDS'
              join third t on t.user_id = n.user_id
              where not exists (select 1 from user_skill x join user_skill y on y.skill_id = x.skill_id and y.kind = 'NEEDS' and y.user_id = s.user_id where x.user_id = t.user_id and x.kind = 'OFFERS')
                and not exists (select 1 from user_block b where (b.user_id = s.user_id and b.blocked_id = t.user_id) or (b.user_id = t.user_id and b.blocked_id = s.user_id))
              group by s.user_id, t.user_id
            ),
            full_ring as (
              select r.*,
                (select a.skill_id from user_skill a join user_skill b on b.skill_id = a.skill_id and b.kind = 'NEEDS' and b.user_id = r.second_id where a.user_id = :me and a.kind = 'OFFERS' order by a.skill_id limit 1) as my_skill,
                (select a.skill_id from user_skill a join user_skill b on b.skill_id = a.skill_id and b.kind = 'NEEDS' and b.user_id = :me where a.user_id = r.third_id and a.kind = 'OFFERS' order by a.skill_id limit 1) as third_skill,
                (select count(*) from user_field a join user_field b on b.field_id = a.field_id where a.user_id = :me and b.user_id in (r.second_id, r.third_id)) as shared
              from ring r
            )
            select f.second_id, f.third_id, f.my_skill, f.second_skill, f.third_skill,
                   a.display_name as my_name, coalesce(ap.headline, '') as my_headline, x.name as my_skill_name,
                   b.display_name as second_name, coalesce(bp.headline, '') as second_headline, y.name as second_skill_name,
                   c.display_name as third_name, coalesce(cp.headline, '') as third_headline, z.name as third_skill_name
            from full_ring f join app_user a on a.id = :me join app_user b on b.id = f.second_id join app_user c on c.id = f.third_id
            join profile ap on ap.user_id = a.id join profile bp on bp.user_id = b.id join profile cp on cp.user_id = c.id
            join skill x on x.id = f.my_skill join skill y on y.id = f.second_skill join skill z on z.id = f.third_skill
            where not exists (select 1 from circle k where k.people = (select string_agg(i::text, ',' order by i::text collate "C") from unnest(array[:me, f.second_id, f.third_id]) i)
                  and ((k.status = 'OPEN' and k.created_at > :opened) or k.status = 'CLOSED' or (k.status = 'ENDED' and k.decided_at > :ended)))
            -- Different people first, so that one popular member does not fill the whole list.
            order by greatest(row_number() over (partition by f.second_id order by f.shared desc, f.third_id), row_number() over (partition by f.third_id order by f.shared desc, f.second_id)), f.shared desc, greatest(b.last_seen_at, c.last_seen_at) desc nulls last, f.second_id, f.third_id limit :most""";

    @Transactional(readOnly = true)
    public Circles circles() {
        var me = access.member().id();
        var suggested = new ArrayList<CircleView>();
        // Variety first: a person who fits many circles is offered in one of them.
        var used = new java.util.HashSet<UUID>();
        for (var f : search(me, null, null, 60)) {
            if (used.contains(f.secondId) || used.contains(f.thirdId)) continue;
            used.add(f.secondId);
            used.add(f.thirdId);
            suggested.add(new CircleView(null, "SUGGESTED", List.of(new Seat(me, f.myName, f.myHeadline, f.mySkillName, false),
                    new Seat(f.secondId, f.secondName, f.secondHeadline, f.secondSkillName, false), new Seat(f.thirdId, f.thirdName, f.thirdHeadline, f.thirdSkillName, false)), null, null));
            if (suggested.size() == SHOWN) break;
        }
        return new Circles(mine(me), suggested);
    }

    /** The reader gives to the second person. Everything is checked again here, because skills may have changed since the page was opened. */
    @Transactional
    public UUID start(CircleInput in) {
        var me = access.member().id();
        if (Stream.of(me, in.secondId(), in.thirdId()).distinct().count() != 3) throw ApiException.invalid("BAD_CHOICE", "A circle needs three different people.");
        var people = Stream.of(me, in.secondId(), in.thirdId()).map(UUID::toString).sorted().collect(Collectors.joining(","));
        db.sql("select pg_advisory_xact_lock(hashtextextended(?, 3))").param(people).query().listOfRows();
        // Another of the three may have been a moment faster. Then this is a yes to theirs.
        var open = db.sql("select id from circle where people = ? and status = 'OPEN' and created_at > ?").params(people, opened()).query(UUID.class).optional();
        if (open.isPresent()) {
            join(open.get());
            return open.get();
        }
        if (db.sql("select count(*) from circle c join circle_member m on m.circle_id = c.id and m.user_id = ? and m.joined_at is not null where c.status = 'OPEN' and c.created_at > ?").params(me, opened()).query(Long.class).single() >= MOST_STARTED) {
            throw ApiException.conflict("TOO_MANY", "You have " + MOST_STARTED + " circles waiting. Wait for some answers first.");
        }
        var found = search(me, in.secondId(), in.thirdId(), 1);
        if (found.isEmpty()) throw ApiException.conflict("CHANGED", "This circle no longer fits. Someone's skills or settings have changed.");
        var f = found.getFirst();
        db.sql("update circle set status = 'ENDED', decided_at = ? where people = ? and status = 'OPEN'").params(time.now(), people).update();
        var id = UUID.randomUUID();
        db.sql("insert into circle (id, people, created_at) values (?, ?, ?)").params(id, people, time.now()).update();
        seat(id, 0, me, f.mySkill);
        seat(id, 1, f.secondId, f.secondSkill);
        seat(id, 2, f.thirdId, f.thirdSkill);
        db.sql("update circle_member set joined_at = ? where circle_id = ? and user_id = ?").params(time.now(), id, me).update();
        notifier.tell(List.of(f.secondId, f.thirdId), "CIRCLE", me, "", "/app/circles");
        return id;
    }

    /** The third yes closes the circle: a private workspace opens with what each of them promised already written down. */
    @Transactional
    public UUID join(UUID id) {
        var me = access.member().id();
        check(id, me);
        var others = db.sql("select user_id from circle_member where circle_id = ? and user_id <> ?").params(id, me).query(UUID.class).list();
        boolean reachable = others.size() == 2 && db.sql("""
                select count(*) = 2 from app_user u where u.id in (:others) and u.status = 'ACTIVE'
                  and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))""")
                .param("others", others).param("me", me).query(Boolean.class).single();
        if (!reachable) throw ApiException.conflict("UNAVAILABLE", "Someone in this circle is no longer available.");
        db.sql("update circle_member set joined_at = coalesce(joined_at, ?) where circle_id = ? and user_id = ?").params(time.now(), id, me).update();
        if (db.sql("select exists (select 1 from circle_member where circle_id = ? and joined_at is null)").param(id).query(Boolean.class).single()) {
            notifier.tell(others, "CIRCLE_JOINED", me, "", "/app/circles");
            return null;
        }
        var space = UUID.randomUUID();
        db.sql("insert into workspace values (?, null, ?)").params(space, time.now()).update();
        db.sql("insert into workspace_member select ?, user_id, ? from circle_member where circle_id = ?").params(space, time.now(), id).update();
        db.sql("""
                insert into workspace_task (id, workspace_id, title, assignee_id, created_at)
                select gen_random_uuid(), ?, left('Help ' || u.display_name || ' with ' || s.name, 200), g.user_id, ?
                from circle_member g join circle_member r on r.circle_id = g.circle_id and r.seat = (g.seat + 1) % 3
                join app_user u on u.id = r.user_id join skill s on s.id = g.skill_id where g.circle_id = ?""").params(space, time.now(), id).update();
        db.sql("update circle set status = 'CLOSED', workspace_id = ?, decided_at = ? where id = ?").params(space, time.now(), id).update();
        notifier.tell(others, "CIRCLE_CLOSED", me, "", "/app/messages/" + space);
        return space;
    }

    /** A no ends the circle for all three. Those who had said yes are told that it ended, never by whom. */
    @Transactional
    public void leave(UUID id) {
        var me = access.member().id();
        check(id, me);
        db.sql("update circle set status = 'ENDED', decided_at = ? where id = ?").params(time.now(), id).update();
        notifier.tell(db.sql("select user_id from circle_member where circle_id = ? and user_id <> ? and joined_at is not null").params(id, me).query(UUID.class).list(), "CIRCLE_ENDED", null, "", "/app/circles");
    }

    private List<Found> search(UUID me, UUID second, UUID third, int most) {
        return db.sql(SEARCH).param("me", me).param("second", second, java.sql.Types.OTHER).param("third", third, java.sql.Types.OTHER).param("considered", CONSIDERED)
                .param("opened", opened()).param("ended", time.now().minusDays(DAYS_AFTER_END)).param("most", most).query(Found.class).list();
    }

    /** Open ones, and those that closed in the last two weeks so that everyone sees the ring complete. */
    private List<CircleView> mine(UUID me) {
        var rows = db.sql("""
                select c.id, c.status, c.workspace_id, c.created_at, m.seat, m.user_id, u.display_name as name, coalesce(p.headline, '') as headline, s.name as skill, m.joined_at
                from circle c join circle_member m on m.circle_id = c.id join app_user u on u.id = m.user_id join profile p on p.user_id = u.id join skill s on s.id = m.skill_id
                where exists (select 1 from circle_member x where x.circle_id = c.id and x.user_id = :me)
                  and ((c.status = 'OPEN' and c.created_at > :opened) or (c.status = 'CLOSED' and c.decided_at > :opened))
                  and not exists (select 1 from circle_member x join user_block b on (b.user_id = :me and b.blocked_id = x.user_id) or (b.user_id = x.user_id and b.blocked_id = :me) where x.circle_id = c.id)
                order by (c.status = 'OPEN') desc, c.created_at desc, c.id, m.seat limit 90""").param("me", me).param("opened", opened()).query(Row.class).list();
        Map<UUID, List<Row>> byCircle = new LinkedHashMap<>();
        for (var r : rows) byCircle.computeIfAbsent(r.id, k -> new ArrayList<>()).add(r);
        var out = new ArrayList<CircleView>();
        for (var c : byCircle.values()) {
            if (c.size() != 3) continue; // Someone has deleted their account.
            while (!c.getFirst().userId.equals(me)) c.add(c.removeFirst());
            var first = c.getFirst();
            out.add(new CircleView(first.id, first.status, c.stream().map(r -> new Seat(r.userId, r.name, r.headline, r.skill, r.joinedAt != null)).toList(), first.workspaceId, first.createdAt));
        }
        return out;
    }

    /** Locks the circle, so two last answers at once cannot open two workspaces. */
    private void check(UUID id, UUID me) {
        var c = db.sql("select status, created_at from circle where id = ? and exists (select 1 from circle_member m where m.circle_id = circle.id and m.user_id = ?) for update")
                .params(id, me).query(State.class).optional().orElseThrow(() -> ApiException.notFound("That circle"));
        if (!c.status.equals("OPEN") || !c.createdAt.isAfter(opened())) throw ApiException.conflict("DECIDED", "This circle is no longer open.");
    }

    private void seat(UUID id, int seat, UUID user, UUID skill) {
        db.sql("insert into circle_member (circle_id, seat, user_id, skill_id) values (?, ?, ?, ?)").params(id, seat, user, skill).update();
    }

    private OffsetDateTime opened() { return time.now().minusDays(DAYS_OPEN); }
}
