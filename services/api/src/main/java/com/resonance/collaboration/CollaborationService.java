package com.resonance.collaboration;

import static com.resonance.collaboration.CollabDtos.*;

import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.accounts.ProfileReader;
import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.network.Notifier;
import com.resonance.security.Access;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Nobody is added to anything without saying yes, and a workspace answers only to its members, staff included. */
@Service
public class CollaborationService {
    static final int MOST_OPEN = 30;
    static final int MESSAGES = 200;
    /** After a no, the same question has to wait this long. */
    static final int DAYS_AFTER_NO = 30;

    record Request(UUID id, UUID fromId, UUID toId, UUID projectId, String status) {}
    record Space(UUID id, UUID projectId, String projectTitle) {}

    private final Access access;
    private final ProjectService projects;
    private final ProfileReader profiles;
    private final JdbcClient db;
    private final Time time;
    private final Notifier notifier;

    public CollaborationService(Access access, ProjectService projects, ProfileReader profiles, JdbcClient db, Time time, Notifier notifier) {
        this.access = access;
        this.projects = projects;
        this.profiles = profiles;
        this.db = db;
        this.time = time;
        this.notifier = notifier;
    }

    /** About a project it is either the owner inviting someone, or someone asking the owner to join. */
    @Transactional
    public void ask(RequestInput in) {
        var account = access.member();
        var me = account.id();
        if (me.equals(in.toId())) throw ApiException.invalid("SELF", "You cannot send a request to yourself.");
        if (in.projectId() == null) {
            profiles.view(in.toId(), account); // The same "not found" as the profile page.
            if (pair(me, in.toId()) != null) throw ApiException.conflict("CONNECTED", "You already share a workspace. Write to them there.");
        } else {
            var p = projects.visible(in.projectId(), me);
            if (!p.ownerId().equals(in.toId())) {
                if (!p.ownerId().equals(me)) throw ApiException.forbidden("OWNER_ONLY", "Only the project's owner can invite people.");
                profiles.view(in.toId(), account);
            }
            if (projects.onTeam(in.projectId(), p.ownerId().equals(me) ? in.toId() : me)) throw ApiException.conflict("CONNECTED", "Already on this project's team.");
        }
        lockPair(me, in.toId()); // Two people asking each other at the same moment must not both succeed.
        if (exists("from_id = ? and to_id = ? and project_id is not distinct from ? and status = 'PENDING'", in.toId(), me, in.projectId())) {
            throw ApiException.conflict("ASKED_YOU", "They have already asked you. Answer them in Messages.");
        }
        if (exists("from_id = ? and to_id = ? and project_id is not distinct from ? and status = 'DECLINED' and decided_at > ?", me, in.toId(), in.projectId(), time.now().minusDays(DAYS_AFTER_NO))) {
            throw ApiException.conflict("SAID_NO", "They said no to this recently. You can ask again " + DAYS_AFTER_NO + " days after their answer.");
        }
        if (db.sql("select count(*) from collaboration_request where from_id = ? and status = 'PENDING'").param(me).query(Long.class).single() >= MOST_OPEN) {
            throw ApiException.conflict("TOO_MANY", "You have " + MOST_OPEN + " requests waiting. Wait for some answers first.");
        }
        try {
            db.sql("insert into collaboration_request (id, from_id, to_id, project_id, message, created_at) values (?, ?, ?, ?, ?, ?)")
                    .params(UUID.randomUUID(), me, in.toId(), in.projectId(), in.message().strip(), time.now()).update();
        } catch (DuplicateKeyException e) {
            throw ApiException.conflict("ALREADY_SENT", "You have already asked. Wait for their answer.");
        }
        notifier.tell(List.of(in.toId()), "REQUEST", me, "", "/app/messages");
    }

    @Transactional(readOnly = true)
    public List<RequestView> requests() {
        return db.sql("""
                select r.id, u.id as other_id, u.display_name as other_name, r.to_id = :me as incoming, r.project_id, p.title as project_title, r.message, r.status, r.workspace_id, r.created_at
                from collaboration_request r join app_user u on u.id = case when r.to_id = :me then r.from_id else r.to_id end
                left join project p on p.id = r.project_id
                where (r.to_id = :me or r.from_id = :me)
                  and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))
                order by (r.status = 'PENDING') desc, r.created_at desc limit 100""").param("me", access.member().id()).query(RequestView.class).list();
    }

    /** Everyone this member has an open request with, or an accepted one whose workspace they both still belong to. */
    @Transactional(readOnly = true)
    public List<Connection> connections() {
        return db.sql("""
                select case when r.from_id = :me then r.to_id else r.from_id end as person_id, r.project_id,
                       case when r.status = 'ACCEPTED' then 'CONNECTED' when r.from_id = :me then 'SENT' else 'RECEIVED' end as state, r.id as request_id, r.workspace_id
                from collaboration_request r
                where (r.from_id = :me or r.to_id = :me)
                  and (r.status = 'PENDING' or (r.status = 'ACCEPTED'
                       and (select count(*) from workspace_member m where m.workspace_id = r.workspace_id and m.user_id in (r.from_id, r.to_id)) = 2))
                order by r.created_at desc limit 1000""").param("me", access.member().id()).query(Connection.class).list();
    }

    @Transactional
    public UUID accept(UUID id) {
        var me = access.member().id();
        var r = open(id, me, false);
        boolean allowed = db.sql("select status = 'ACTIVE' from app_user where id = ?").param(r.fromId).query(Boolean.class).single() && !profiles.blocked(me, r.fromId);
        if (!allowed) throw ApiException.conflict("UNAVAILABLE", "This person is no longer available.");
        var space = r.projectId == null ? pairOrNew(r.fromId, me) : joinProject(r);
        decide(id, "ACCEPTED", space);
        notifier.tell(List.of(r.fromId), "ACCEPTED", me, "", "/app/messages/" + space);
        // A question asked in both directions is answered once. Requests from before that was refused can still exist.
        db.sql("update collaboration_request set status = 'ACCEPTED', workspace_id = ?, decided_at = ? where from_id = ? and to_id = ? and project_id is not distinct from ? and status = 'PENDING'")
                .params(java.util.Arrays.asList(space, time.now(), me, r.fromId, r.projectId)).update();
        return space;
    }

    @Transactional
    public void decline(UUID id) { open(id, access.member().id(), false); decide(id, "DECLINED", null); }

    @Transactional
    public void withdraw(UUID id) { open(id, access.member().id(), true); decide(id, "WITHDRAWN", null); }

    @Transactional(readOnly = true)
    public List<WorkspaceView> workspaces() {
        return db.sql("""
                select w.id, w.project_id, p.title as project_title,
                       coalesce((select string_agg(u.display_name, ', ' order by u.display_name) from workspace_member x join app_user u on u.id = x.user_id where x.workspace_id = w.id and x.user_id <> :me), '') as people,
                       l.body as last_message, l.created_at as last_at,
                       (select count(*) from message n where n.workspace_id = w.id and n.created_at > m.read_at and n.author_id <> :me)::int as unread
                from workspace_member m join workspace w on w.id = m.workspace_id left join project p on p.id = w.project_id
                left join lateral (select body, created_at from message where workspace_id = w.id order by created_at desc limit 1) l on true
                where m.user_id = :me order by coalesce(l.created_at, w.created_at) desc limit 200""").param("me", access.member().id()).query(WorkspaceView.class).list();
    }

    /**
     * Reading a workspace marks it as read. With {@code after}, only what came since that message: an open chat asks every
     * few seconds and already has the rest. The ten seconds of overlap cover messages that were saved out of order.
     */
    @Transactional
    public WorkspaceDetail workspace(UUID id, UUID after) {
        var me = access.member().id();
        var s = space(id, me);
        var since = after == null ? null : db.sql("select created_at from message where id = ? and workspace_id = ?").params(after, id).query(java.time.OffsetDateTime.class).optional().map(t -> t.minusSeconds(10)).orElse(null);
        var messages = new java.util.ArrayList<>(db.sql("""
                select m.id, m.author_id, u.display_name as author_name, m.body, m.created_at from message m join app_user u on u.id = m.author_id
                where m.workspace_id = ? and m.created_at >= coalesce(?::timestamptz, '-infinity') order by m.created_at desc, m.id limit ?""").params(java.util.Arrays.asList(id, since, MESSAGES)).query(MessageView.class).list());
        Collections.reverse(messages);
        if (!messages.isEmpty()) {
            db.sql("update workspace_member set read_at = ? where workspace_id = ? and user_id = ? and read_at < ?").params(messages.getLast().createdAt(), id, me, messages.getLast().createdAt()).update();
        }
        return new WorkspaceDetail(id, s.projectId, s.projectTitle, members(id), messages);
    }

    @Transactional
    public void send(UUID id, MessageInput in) {
        var me = access.member().id();
        var s = space(id, me);
        var others = members(id).stream().map(Named::id).filter(x -> !x.equals(me)).toList();
        if (others.isEmpty()) throw ApiException.conflict("ALONE", "Nobody else is in this workspace any more.");
        if (s.projectId == null && others.stream().allMatch(o -> profiles.blocked(me, o))) throw ApiException.forbidden("UNAVAILABLE", "You cannot write to this person.");
        db.sql("insert into message values (?, ?, ?, ?, ?)").params(UUID.randomUUID(), id, me, in.body().strip(), time.now()).update();
    }

    /** Leaving a project's workspace also leaves its team. The owner stays: a project always has one. */
    @Transactional
    public void leave(UUID id) {
        var me = access.member().id();
        var s = space(id, me);
        if (s.projectId != null) {
            if (db.sql("select owner_id = ? from project where id = ?").params(me, s.projectId).query(Boolean.class).single()) {
                throw ApiException.conflict("OWNER", "You own this project, so you cannot leave it.");
            }
            db.sql("delete from project_member where project_id = ? and user_id = ?").params(s.projectId, me).update();
        }
        db.sql("delete from workspace_member where workspace_id = ? and user_id = ?").params(id, me).update();
    }

    private Request open(UUID id, UUID me, boolean mine) {
        var r = db.sql("select id, from_id, to_id, project_id, status from collaboration_request where id = ? and " + (mine ? "from_id" : "to_id") + " = ? for update")
                .params(id, me).query(Request.class).optional().orElseThrow(() -> ApiException.notFound("That request"));
        if (!r.status.equals("PENDING")) throw ApiException.conflict("DECIDED", "This request has already been answered.");
        return r;
    }

    private void decide(UUID id, String status, UUID space) {
        db.sql("update collaboration_request set status = ?, workspace_id = ?, decided_at = ? where id = ?").params(status, space, time.now(), id).update();
    }

    private UUID joinProject(Request r) {
        // The row lock keeps two answers at once from making two workspaces.
        var owner = db.sql("select owner_id from project where id = ? for update").param(r.projectId).query(UUID.class).single();
        if (!owner.equals(r.fromId) && !owner.equals(r.toId)) throw ApiException.conflict("UNAVAILABLE", "This project has changed hands. Ask again.");
        var joiner = owner.equals(r.fromId) ? r.toId : r.fromId;
        db.sql("insert into project_member values (?, ?, ?) on conflict do nothing").params(r.projectId, joiner, time.now()).update();
        var space = db.sql("select id from workspace where project_id = ?").param(r.projectId).query(UUID.class).optional().orElseGet(() -> create(r.projectId));
        enter(space, owner);
        enter(space, joiner);
        return space;
    }

    private UUID pairOrNew(UUID a, UUID b) {
        lockPair(a, b);
        var found = pair(a, b);
        if (found != null) return found;
        var space = create(null);
        enter(space, a);
        enter(space, b);
        return space;
    }

    /** One lock per pair, whichever way round they asked. Held until the transaction ends. */
    private void lockPair(UUID a, UUID b) {
        var key = a.compareTo(b) < 0 ? a + ":" + b : b + ":" + a;
        db.sql("select pg_advisory_xact_lock(hashtextextended(?, 2))").param(key).query().listOfRows();
    }

    private boolean exists(String where, Object... args) {
        return db.sql("select exists (select 1 from collaboration_request where " + where + ")").params(java.util.Arrays.asList(args)).query(Boolean.class).single();
    }

    private UUID pair(UUID a, UUID b) {
        return db.sql("""
                select w.id from collaboration_request r join workspace w on w.id = r.workspace_id
                where r.project_id is null and ((r.from_id = ? and r.to_id = ?) or (r.from_id = ? and r.to_id = ?))
                  and (select count(*) from workspace_member m where m.workspace_id = w.id and m.user_id in (?, ?)) = 2 limit 1""")
                .params(a, b, b, a, a, b).query(UUID.class).optional().orElse(null);
    }

    private UUID create(UUID projectId) {
        var id = UUID.randomUUID();
        db.sql("insert into workspace values (?, ?, ?)").params(id, projectId, time.now()).update();
        return id;
    }

    private void enter(UUID space, UUID user) {
        db.sql("insert into workspace_member values (?, ?, ?) on conflict do nothing").params(space, user, time.now()).update();
    }

    private Space space(UUID id, UUID me) {
        return db.sql("select w.id, w.project_id, p.title as project_title from workspace w join workspace_member m on m.workspace_id = w.id and m.user_id = ? left join project p on p.id = w.project_id where w.id = ?")
                .params(me, id).query(Space.class).optional().orElseThrow(() -> ApiException.notFound("That workspace"));
    }

    private List<Named> members(UUID id) {
        return db.sql("select u.id, u.display_name as name from workspace_member m join app_user u on u.id = m.user_id where m.workspace_id = ? order by u.display_name").param(id).query(Named.class).list();
    }
}
