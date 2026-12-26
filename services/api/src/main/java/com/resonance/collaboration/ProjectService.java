package com.resonance.collaboration;

import static com.resonance.collaboration.CollabDtos.*;

import com.resonance.accounts.ProfileDtos.FieldRef;
import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.common.ApiException;
import com.resonance.common.Page;
import com.resonance.common.Time;
import com.resonance.security.Access;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {
    static final int MOST_PROJECTS = 50;
    /** A team project looks exactly like one that does not exist, and a block works in both directions. */
    static final String VISIBLE = """
             (exists (select 1 from project_member pm where pm.project_id = p.id and pm.user_id = :me)
              or (p.visibility = 'MEMBERS' and o.status = 'ACTIVE'
                  and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = o.id) or (b.user_id = o.id and b.blocked_id = :me))))""";

    record Row(UUID id, String title, String problem, String description, String objective, Stage stage, String visibility, UUID fieldId, UUID ownerId, OffsetDateTime createdAt) {}
    record CardRow(UUID id, String title, String problem, Stage stage, String visibility, String fieldName, String fieldSlug, UUID ownerId, String ownerName, int people, OffsetDateTime updatedAt) {}
    record SkillRow(UUID projectId, String name) {}

    private final Access access;
    private final JdbcClient db;
    private final Time time;

    public ProjectService(Access access, JdbcClient db, Time time) {
        this.access = access;
        this.db = db;
        this.time = time;
    }

    @Transactional(readOnly = true)
    public Page<ProjectCard> search(String q, String field, boolean mine, int page) {
        var args = new HashMap<String, Object>();
        args.put("me", access.member().id());
        var sql = new StringBuilder("""
                select p.id, p.title, p.problem, p.stage, p.visibility, f.name as field_name, f.slug as field_slug, p.owner_id, o.display_name as owner_name,
                       (select count(*) from project_member c where c.project_id = p.id)::int as people, p.updated_at
                from project p join app_user o on o.id = p.owner_id left join research_field f on f.id = p.field_id
                where""").append(VISIBLE);
        if (mine) sql.append(" and exists (select 1 from project_member m where m.project_id = p.id and m.user_id = :me)");
        if (q != null && !q.isBlank()) {
            sql.append("""
                     and (p.title ilike :q or p.problem ilike :q or exists (select 1 from project_skill ps join skill s on s.id = ps.skill_id where ps.project_id = p.id and s.name ilike :q))""");
            args.put("q", Page.contains(q));
        }
        if (field != null && !field.isBlank()) {
            sql.append(" and f.slug = :field");
            args.put("field", field);
        }
        sql.append(" order by p.updated_at desc, p.id limit :limit offset :offset");
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        var rows = Page.of(db.sql(sql.toString()).params(args).query(CardRow.class).list(), page);
        if (rows.items().isEmpty()) return new Page<>(List.of(), page, false);
        var skills = new HashMap<UUID, List<String>>();
        db.sql("select ps.project_id, s.name from project_skill ps join skill s on s.id = ps.skill_id where ps.project_id in (:ids) order by s.name")
                .param("ids", rows.items().stream().map(CardRow::id).toList()).query(SkillRow.class).list()
                .forEach(s -> skills.computeIfAbsent(s.projectId, k -> new ArrayList<>()).add(s.name));
        return new Page<>(rows.items().stream().map(r -> new ProjectCard(r.id, r.title, r.problem, r.stage, r.visibility, r.fieldName, r.fieldSlug, r.ownerId, r.ownerName,
                skills.getOrDefault(r.id, List.of()), r.people, r.updatedAt)).toList(), page, rows.hasMore());
    }

    @Transactional(readOnly = true)
    public ProjectView view(UUID id) {
        var me = access.member().id();
        var p = visible(id, me);
        boolean onTeam = onTeam(id, me);
        return new ProjectView(id, p.title, p.problem, p.description, p.objective, p.stage, p.visibility,
                p.fieldId == null ? null : db.sql("select id, slug, name, mode_n, mode_m from research_field where id = ?").param(p.fieldId).query(FieldRef.class).single(),
                p.ownerId,
                db.sql("select s.id, s.name from project_skill ps join skill s on s.id = ps.skill_id where ps.project_id = ? order by s.name").param(id).query(Named.class).list(),
                db.sql("select u.id, u.display_name as name from project_member m join app_user u on u.id = m.user_id where m.project_id = ? order by m.joined_at, u.id").param(id).query(Named.class).list(),
                db.sql("""
                        select u.id, a.display_name as author_name, u.stage, u.kind, u.body, u.link, u.created_at
                        from project_update u left join app_user a on a.id = u.author_id where u.project_id = ? order by u.created_at desc limit 200""").param(id).query(UpdateView.class).list(),
                p.ownerId.equals(me), onTeam,
                onTeam ? db.sql("select w.id from workspace w join workspace_member m on m.workspace_id = w.id and m.user_id = ? where w.project_id = ?").params(me, id).query(UUID.class).optional().orElse(null) : null,
                p.createdAt);
    }

    @Transactional
    public UUID create(ProjectInput in) {
        var me = access.member().id();
        if (db.sql("select count(*) from project where owner_id = ?").param(me).query(Long.class).single() >= MOST_PROJECTS) {
            throw ApiException.conflict("TOO_MANY", "You already own " + MOST_PROJECTS + " projects.");
        }
        var id = UUID.randomUUID();
        var now = time.now();
        db.sql("insert into project (id, owner_id, field_id, title, problem, description, objective, stage, visibility, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, 'IDEA', ?, ?, ?)")
                .params(id, me, field(in.fieldId(), me), in.title().strip(), in.problem().strip(), in.description().strip(), in.objective().strip(), in.visibility(), now, now).update();
        db.sql("insert into project_member values (?, ?, ?)").params(id, me, now).update();
        skills(id, me, in.skillIds());
        return id;
    }

    @Transactional
    public void save(UUID id, ProjectInput in) {
        var me = access.member().id();
        owned(id, me);
        db.sql("update project set field_id = ?, title = ?, problem = ?, description = ?, objective = ?, visibility = ?, updated_at = ? where id = ?")
                .params(field(in.fieldId(), me), in.title().strip(), in.problem().strip(), in.description().strip(), in.objective().strip(), in.visibility(), time.now(), id).update();
        db.sql("delete from project_skill where project_id = ?").param(id).update();
        skills(id, me, in.skillIds());
    }

    @Transactional
    public void delete(UUID id) {
        owned(id, access.member().id());
        db.sql("delete from project where id = ?").param(id).update();
    }

    /** Anyone on the team can add to the record. Only the owner moves the stage, and a proven one needs evidence. */
    @Transactional
    public void addUpdate(UUID id, ProjectUpdateInput in) {
        var me = access.member().id();
        var p = visible(id, me);
        if (!onTeam(id, me)) throw ApiException.forbidden("NOT_ALLOWED", "Only the project's team can do this.");
        if (in.stage() != p.stage) {
            if (!p.ownerId.equals(me)) throw ApiException.forbidden("OWNER_ONLY", "Only the project's owner can change its stage.");
            if (in.stage().needsEvidence() && in.link().isBlank()) throw ApiException.invalid("EVIDENCE", "This stage needs a link to the evidence, so that others can check it.");
            if (in.stage() == Stage.EXPERIMENT_RESULTS && in.kind() != Kind.EXPERIMENT) throw ApiException.invalid("EVIDENCE", "Experimental results need evidence from an experiment. A theory or a simulation is not one.");
            if (in.stage() == Stage.REPLICATED && in.kind() != Kind.REVIEW) throw ApiException.invalid("EVIDENCE", "This stage needs a review or replication by someone outside the team.");
        }
        var now = time.now();
        db.sql("insert into project_update values (?, ?, ?, ?, ?, ?, ?, ?)").params(UUID.randomUUID(), id, me, in.stage().name(), in.kind().name(), in.body().strip(), in.link(), now).update();
        db.sql("update project set stage = ?, updated_at = ? where id = ?").params(in.stage().name(), now, id).update();
    }

    Row visible(UUID id, UUID me) {
        return db.sql("select p.id, p.title, p.problem, p.description, p.objective, p.stage, p.visibility, p.field_id, p.owner_id, p.created_at from project p join app_user o on o.id = p.owner_id where p.id = :id and" + VISIBLE)
                .param("id", id).param("me", me).query(Row.class).optional().orElseThrow(() -> ApiException.notFound("That project"));
    }

    boolean onTeam(UUID id, UUID user) {
        return db.sql("select exists (select 1 from project_member where project_id = ? and user_id = ?)").params(id, user).query(Boolean.class).single();
    }

    private void owned(UUID id, UUID me) {
        if (!visible(id, me).ownerId.equals(me)) throw ApiException.forbidden("OWNER_ONLY", "Only the project's owner can do this.");
    }

    private UUID field(UUID id, UUID me) {
        if (id != null && !db.sql("select exists (select 1 from research_field where id = ? and (status = 'APPROVED' or created_by = ?))").params(id, me).query(Boolean.class).single()) {
            throw ApiException.invalid("BAD_CHOICE", "That field is no longer available. Reload and try again.");
        }
        return id;
    }

    private void skills(UUID id, UUID me, List<UUID> ids) {
        var wanted = new LinkedHashSet<>(ids);
        if (wanted.isEmpty()) return;
        int n = db.sql("insert into project_skill select :id, s.id from skill s where s.id in (:ids) and (s.status = 'APPROVED' or s.created_by = :me)")
                .param("id", id).param("ids", wanted).param("me", me).update();
        if (n != wanted.size()) throw ApiException.invalid("BAD_CHOICE", "One of your choices is no longer available. Reload and try again.");
    }
}
