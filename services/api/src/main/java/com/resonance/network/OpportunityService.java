package com.resonance.network;

import static com.resonance.network.NetworkDtos.*;

import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.common.ApiException;
import com.resonance.common.Page;
import com.resonance.common.Time;
import com.resonance.organisations.OrgRole;
import com.resonance.security.Access;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What checked organisations offer, who follows them, and which research they asked to hear about. */
@Service
public class OpportunityService {
    static final int MOST_OPEN = 50;
    private static final UUID NOBODY = new UUID(0, 0);

    record Seat(UUID id, String slug, String name, String role, boolean verified) {}
    record Row(UUID id, OpportunityKind kind, String title, String body, String location, String link, LocalDate closesOn, String fieldName, String orgSlug, String orgName,
               String skills, boolean interested, boolean canManage, int interestedCount, OffsetDateTime createdAt) {
        Opportunity view() {
            return new Opportunity(id, kind, title, body, location, link, closesOn, fieldName, orgSlug, orgName, skills == null ? List.of() : List.of(skills.split("\\|")), interested, canManage,
                    canManage ? interestedCount : null, createdAt);
        }
    }

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final Notifier notifier;

    public OpportunityService(Access access, JdbcClient db, Time time, Notifier notifier) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.notifier = notifier;
    }

    /** Anyone can read them, signed in or not. Only checked organisations are listed, and only what is still open. */
    @Transactional(readOnly = true)
    public Page<Opportunity> search(String q, String kind, String field, String org, int page) {
        var viewer = access.memberOrNull();
        var args = new HashMap<String, Object>();
        args.put("me", viewer == null ? NOBODY : viewer.id());
        args.put("today", time.now().toLocalDate());
        var sql = new StringBuilder("""
                select x.id, x.kind, x.title, x.body, x.location, x.link, x.closes_on, f.name as field_name, o.slug as org_slug, o.name as org_name,
                       (select string_agg(s.name, '|' order by s.name) from opportunity_skill os join skill s on s.id = os.skill_id where os.opportunity_id = x.id) as skills,
                       exists (select 1 from opportunity_interest i where i.opportunity_id = x.id and i.user_id = :me) as interested,
                       coalesce(m.role in ('OWNER', 'ADMIN', 'MANAGER'), false) as can_manage,
                       (select count(*) from opportunity_interest i where i.opportunity_id = x.id)::int as interested_count, x.created_at
                from opportunity x join organisation o on o.id = x.organisation_id left join research_field f on f.id = x.field_id
                left join organisation_member m on m.organisation_id = o.id and m.user_id = :me
                where o.verified_at is not null and (x.closes_on is null or x.closes_on >= :today)""");
        if (q != null && !q.isBlank()) {
            sql.append(" and (x.title ilike :q or x.body ilike :q or o.name ilike :q or exists (select 1 from opportunity_skill os join skill s on s.id = os.skill_id where os.opportunity_id = x.id and s.name ilike :q))");
            args.put("q", Page.contains(q));
        }
        if (kind != null && !kind.isBlank()) { sql.append(" and x.kind = :kind"); args.put("kind", kind); }
        if (field != null && !field.isBlank()) { sql.append(" and f.slug = :field"); args.put("field", field); }
        if (org != null && !org.isBlank()) { sql.append(" and o.slug = :org"); args.put("org", org); }
        sql.append(" order by x.created_at desc, x.id limit :limit offset :offset");
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        return Page.of(db.sql(sql.toString()).params(args).query(Row.class).list().stream().map(Row::view).toList(), page);
    }

    @Transactional
    public UUID publish(String slug, OpportunityInput in) {
        var me = access.member().id();
        var org = seat(slug, me);
        if (!org.verified) throw ApiException.conflict("NOT_VERIFIED", "The organisation has to be verified before it can publish.");
        if (in.closesOn() != null && in.closesOn().isBefore(time.now().toLocalDate())) throw ApiException.invalid("BAD_DATE", "Choose a closing date that has not passed.");
        if (db.sql("select count(*) from opportunity where organisation_id = ?").param(org.id).query(Long.class).single() >= MOST_OPEN) {
            throw ApiException.conflict("TOO_MANY", "Remove an old one first. An organisation can have " + MOST_OPEN + ".");
        }
        if (in.fieldId() != null && !db.sql("select exists (select 1 from research_field where id = ? and status = 'APPROVED')").param(in.fieldId()).query(Boolean.class).single()) {
            throw ApiException.invalid("BAD_CHOICE", "That field is no longer available. Reload and try again.");
        }
        var id = UUID.randomUUID();
        db.sql("insert into opportunity values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(id, org.id, me, in.kind().name(), in.title().strip(), in.body().strip(), in.location().strip(), in.link(), in.closesOn(), in.fieldId(), time.now())).update();
        var skills = new LinkedHashSet<>(in.skillIds());
        if (!skills.isEmpty()) {
            int n = db.sql("insert into opportunity_skill select :id, s.id from skill s where s.id in (:ids) and s.status = 'APPROVED'").param("id", id).param("ids", skills).update();
            if (n != skills.size()) throw ApiException.invalid("BAD_CHOICE", "One of your choices is no longer available. Reload and try again.");
        }
        // Followers hear about it, and so do people who can do what it asks for.
        var people = db.sql("""
                select user_id from (
                  select user_id from organisation_follow where organisation_id = :org
                  union select us.user_id from opportunity_skill os join user_skill us on us.skill_id = os.skill_id and us.kind = 'OFFERS' where os.opportunity_id = :id
                ) x join app_user u on u.id = x.user_id where u.status = 'ACTIVE' and u.onboarded_at is not null limit 500""")
                .param("org", org.id).param("id", id).query(UUID.class).list();
        notifier.tell(people, "OPPORTUNITY", me, org.name + ": " + in.title().strip(), "/app/opportunities?org=" + org.slug);
        return id;
    }

    @Transactional
    public void remove(UUID id) {
        var me = access.member().id();
        seat(slugOf(id), me);
        db.sql("delete from opportunity where id = ?").param(id).update();
    }

    /** One message to the organisation. Whoever runs it can read the message and open the profile. */
    @Transactional
    public void interested(UUID id, InterestInput in) {
        var me = access.member().id();
        var slug = slugOf(id);
        record Open(UUID org, String title, boolean open) {}
        var o = db.sql("select x.organisation_id as org, x.title, o.verified_at is not null and (x.closes_on is null or x.closes_on >= ?) as open from opportunity x join organisation o on o.id = x.organisation_id where x.id = ?")
                .params(time.now().toLocalDate(), id).query(Open.class).single();
        if (!o.open()) throw ApiException.conflict("CLOSED", "This has closed.");
        db.sql("insert into opportunity_interest values (?, ?, ?, ?) on conflict (opportunity_id, user_id) do update set message = excluded.message").params(id, me, in.message().strip(), time.now()).update();
        notifier.tell(db.sql("select user_id from organisation_member where organisation_id = ? and role in ('OWNER', 'ADMIN', 'MANAGER')").param(o.org()).query(UUID.class).list(),
                "INTEREST", me, o.title(), "/app/organisations/" + slug + "#opportunities");
    }

    @Transactional(readOnly = true)
    public List<Interest> interest(UUID id) {
        seat(slugOf(id), access.member().id());
        return db.sql("select u.id as user_id, u.display_name as name, i.message, i.created_at from opportunity_interest i join app_user u on u.id = i.user_id where i.opportunity_id = ? and u.status = 'ACTIVE' order by i.created_at desc limit 500")
                .param(id).query(Interest.class).list();
    }

    @Transactional(readOnly = true)
    public OrgNetwork network(String slug) {
        var viewer = access.memberOrNull();
        var org = open(slug, viewer == null ? NOBODY : viewer.id());
        return new OrgNetwork(db.sql("select count(*) from organisation_follow where organisation_id = ?").param(org).query(Integer.class).single(),
                viewer != null && db.sql("select exists (select 1 from organisation_follow where organisation_id = ? and user_id = ?)").params(org, viewer.id()).query(Boolean.class).single(),
                db.sql("select f.id, f.name from organisation_field x join research_field f on f.id = x.field_id where x.organisation_id = ? order by f.name").param(org).query(Named.class).list());
    }

    @Transactional
    public void follow(String slug, boolean on) {
        var me = access.member().id();
        var org = open(slug, me);
        if (on) db.sql("insert into organisation_follow values (?, ?) on conflict do nothing").params(org, me).update();
        else db.sql("delete from organisation_follow where organisation_id = ? and user_id = ?").params(org, me).update();
    }

    @Transactional
    public void fields(String slug, FieldsInput in) {
        var org = seat(slug, access.member().id());
        db.sql("delete from organisation_field where organisation_id = ?").param(org.id).update();
        var ids = new LinkedHashSet<>(in.fieldIds());
        if (!ids.isEmpty()) db.sql("insert into organisation_field select :org, f.id from research_field f where f.id in (:ids) and f.status = 'APPROVED'").param("org", org.id).param("ids", ids).update();
    }

    private String slugOf(UUID opportunity) {
        return db.sql("select o.slug from opportunity x join organisation o on o.id = x.organisation_id where x.id = ?").param(opportunity).query(String.class).optional()
                .orElseThrow(() -> ApiException.notFound("That opportunity"));
    }

    private UUID open(String slug, UUID me) {
        return db.sql("select o.id from organisation o where o.slug = ? and (o.verified_at is not null or exists (select 1 from organisation_member m where m.organisation_id = o.id and m.user_id = ?))")
                .params(slug, me).query(UUID.class).optional().orElseThrow(() -> ApiException.notFound("That organisation"));
    }

    /** Whoever may speak for the organisation. Outsiders get "not found", like everywhere else. */
    private Seat seat(String slug, UUID me) {
        var s = db.sql("select o.id, o.slug, o.name, m.role, o.verified_at is not null as verified from organisation o join organisation_member m on m.organisation_id = o.id where o.slug = ? and m.user_id = ?")
                .params(slug, me).query(Seat.class).optional().orElseThrow(() -> ApiException.notFound("That organisation"));
        if (!OrgRole.valueOf(s.role).atLeast(OrgRole.MANAGER)) throw ApiException.forbidden("NOT_ALLOWED", "Your role in this organisation does not allow that.");
        return s;
    }
}
