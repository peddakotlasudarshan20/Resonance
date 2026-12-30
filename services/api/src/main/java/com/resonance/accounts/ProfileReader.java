package com.resonance.accounts;

import static com.resonance.accounts.ProfileDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.Page;
import com.resonance.security.Caller;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Reads profiles for a given viewer. Visibility is decided here and nowhere else. */
@Component
@Transactional(readOnly = true)
public class ProfileReader {
    record SectionRow(String section, String visibility) {}
    record CardRow(UUID id, String displayName, String headline, String skillsVisibility) {}
    record Tag(UUID userId, String kind, String name) {}
    record FieldTag(UUID userId, UUID id, String slug, String name, int modeN, int modeM) {}

    private final JdbcClient db;
    private final AppUsers users;
    private final Profiles profiles;

    public ProfileReader(JdbcClient db, AppUsers users, Profiles profiles) {
        this.db = db;
        this.users = users;
        this.profiles = profiles;
    }

    public ProfileView view(UUID id, Caller.Account viewer) {
        boolean own = viewer != null && viewer.id().equals(id);
        var user = users.findById(id).orElseThrow(() -> ApiException.notFound("That member"));
        var p = profiles.findById(id).orElseThrow(() -> ApiException.notFound("That member"));
        if (!own) {
            boolean allowed = user.status().equals("ACTIVE") && user.onboardedAt() != null
                    && (p.visibility().equals("PUBLIC") || (p.visibility().equals("MEMBERS") && viewer != null))
                    && (viewer == null || !blocked(id, viewer.id()));
            // The same answer as for a profile that does not exist, so nobody can probe for hidden members.
            if (!allowed) throw ApiException.notFound("That member");
        }
        var sections = sections(id);
        boolean connected = viewer != null && connected(id, viewer.id());
        java.util.function.Predicate<Section> show = s -> own || switch (sections.get(s)) {
            case PUBLIC -> true;
            case MEMBERS -> viewer != null;
            case CONNECTIONS -> connected;
            case PRIVATE -> false;
        };
        return new ProfileView(id, user.displayName(), p.headline(), p.photoUrl(), own ? p.phone() : null, own && p.phoneVerified(), identities(id),
                db.sql("select f.id, f.slug, f.name, f.mode_n, f.mode_m from user_field uf join research_field f on f.id = uf.field_id where uf.user_id = ? order by f.name")
                        .param(id).query(FieldRef.class).list(),
                db.sql("select s.id, s.name from user_subtopic us join subtopic s on s.id = us.subtopic_id where us.user_id = ? order by s.name")
                        .param(id).query(Named.class).list(),
                db.sql("select kind, checked_at, basis from user_badge where user_id = ? order by checked_at").param(id).query(Badge.class).list(),
                db.sql("""
                        select o.slug as organisation_slug, o.name as organisation_name, m.title, m.affiliation_confirmed_at as confirmed_at
                        from organisation_member m join organisation o on o.id = m.organisation_id
                        where m.user_id = ? and m.affiliation_confirmed_at is not null and o.verified_at is not null order by o.name""")
                        .param(id).query(Affiliation.class).list(),
                // Part of a person's background, so they follow its setting.
                show.test(Section.BACKGROUND) ? publications(id) : List.of(), show.test(Section.BACKGROUND) ? achievements(id) : List.of(),
                user.createdAt(),
                show.test(Section.ABOUT) ? new ProfileView.About(p.bio(), p.curiosity()) : null,
                show.test(Section.BACKGROUND) ? new ProfileView.Background(p.education(), p.university(), p.affiliation(), p.experience()) : null,
                show.test(Section.SKILLS) ? new ProfileView.Skills(skills(id, "OFFERS"), skills(id, "NEEDS"), p.helpNeeded()) : null,
                show.test(Section.GOALS) ? new ProfileView.Goals(p.learningGoals()) : null,
                show.test(Section.LOCATION) ? new ProfileView.Location(p.country(),
                        db.sql("select code from user_language where user_id = ? order by code").param(id).query(String.class).list()) : null,
                show.test(Section.AVAILABILITY) ? new ProfileView.Availability(p.availability(), p.openToMentoring()) : null);
    }

    public ProfileSettings settings(UUID id) {
        var p = profiles.findById(id).orElseThrow();
        return new ProfileSettings(p.discoverable(), p.visibility(), sections(id));
    }

    public Page<MemberCard> search(String q, String field, String skill, int page, Caller.Account viewer) {
        // Permissions are part of the query, so a page never shrinks and a count never leaks.
        var sql = new StringBuilder("""
                select u.id, u.display_name, p.headline, coalesce(v.visibility, 'MEMBERS') as skills_visibility
                from app_user u join profile p on p.user_id = u.id
                left join profile_section_visibility v on v.user_id = u.id and v.section = 'SKILLS'
                where u.status = 'ACTIVE' and u.onboarded_at is not null and p.discoverable""");
        var args = new HashMap<String, Object>();
        String skillsVisible;
        if (viewer == null) {
            sql.append(" and p.visibility = 'PUBLIC'");
            skillsVisible = "v.visibility = 'PUBLIC'";
        } else {
            sql.append('\n').append("""
                    and p.visibility in ('PUBLIC', 'MEMBERS') and u.id <> :me
                     and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))""");
            args.put("me", viewer.id());
            skillsVisible = "coalesce(v.visibility, 'MEMBERS') in ('PUBLIC', 'MEMBERS')";
        }
        if (q != null && !q.isBlank()) {
            sql.append(" and (u.display_name ilike :q or p.headline ilike :q or (").append(skillsVisible).append("""
                    ) and exists (select 1 from user_skill us join skill s on s.id = us.skill_id
                      where us.user_id = u.id and us.kind = 'OFFERS' and s.name ilike :q)
                    or exists (select 1 from user_field uf join research_field f on f.id = uf.field_id where uf.user_id = u.id and f.name ilike :q)
                    or exists (select 1 from user_subtopic ut join subtopic t on t.id = ut.subtopic_id where ut.user_id = u.id and t.name ilike :q))""");
            args.put("q", Page.contains(q));
        }
        if (field != null && !field.isBlank()) {
            sql.append(" and exists (select 1 from user_field uf join research_field f on f.id = uf.field_id where uf.user_id = u.id and f.slug = :field)");
            args.put("field", field);
        }
        if (skill != null && !skill.isBlank()) {
            sql.append(" and ").append(skillsVisible).append('\n').append("""
                    and exists (select 1 from user_skill us join skill s on s.id = us.skill_id
                      where us.user_id = u.id and us.kind = 'OFFERS' and lower(s.name) = lower(:skill))""");
            args.put("skill", skill);
        }
        sql.append(" order by u.created_at desc, u.id limit :limit offset :offset");
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        var rows = Page.of(db.sql(sql.toString()).params(args).query(CardRow.class).list(), page);
        return new Page<>(cards(rows.items(), viewer), page, rows.hasMore());
    }

    private List<MemberCard> cards(List<CardRow> rows, Caller.Account viewer) {
        if (rows.isEmpty()) return List.of();
        var ids = rows.stream().map(CardRow::id).toList();
        var fields = new HashMap<UUID, List<FieldRef>>();
        db.sql("select uf.user_id, f.id, f.slug, f.name, f.mode_n, f.mode_m from user_field uf join research_field f on f.id = uf.field_id where uf.user_id in (:ids) order by f.name")
                .param("ids", ids).query(FieldTag.class).list()
                .forEach(t -> fields.computeIfAbsent(t.userId, k -> new ArrayList<>()).add(new FieldRef(t.id, t.slug, t.name, t.modeN, t.modeM)));
        var tags = new HashMap<String, List<String>>();
        db.sql("""
                select us.user_id, us.kind, s.name from user_skill us join skill s on s.id = us.skill_id where us.user_id in (:ids)
                union all select ui.user_id, 'IDENTITY', t.name from user_identity ui join identity_type t on t.code = ui.identity_code where ui.user_id in (:ids)
                union all select user_id, 'BADGE', kind from user_badge where user_id in (:ids)
                union all select user_id, 'PHOTO', left(md5(photo_url), 12) from profile where user_id in (:ids) and photo_url <> '' order by 3""")
                .param("ids", ids).query(Tag.class).list()
                .forEach(t -> tags.computeIfAbsent(t.kind + t.userId, k -> new ArrayList<>()).add(t.name));
        return rows.stream().map(r -> {
            boolean skills = r.skillsVisibility.equals("PUBLIC") || (viewer != null && r.skillsVisibility.equals("MEMBERS"));
            return new MemberCard(r.id, r.displayName, r.headline, tags.getOrDefault("IDENTITY" + r.id, List.of()),
                    fields.getOrDefault(r.id, List.of()),
                    skills ? tags.getOrDefault("OFFERS" + r.id, List.of()) : List.of(),
                    skills ? tags.getOrDefault("NEEDS" + r.id, List.of()) : List.of(),
                    tags.getOrDefault("BADGE" + r.id, List.of()),
                    tags.getOrDefault("PHOTO" + r.id, List.of()).stream().findFirst().orElse(null));
        }).toList();
    }

    /** Only for people whose profile this viewer could open. The others are left out without a word. */
    public List<MemberPhoto> photos(List<UUID> ids, Caller.Account viewer) {
        if (ids.isEmpty()) return List.of();
        UUID me = viewer == null ? new UUID(0, 0) : viewer.id();
        return db.sql("""
                select u.id, p.photo_url from app_user u join profile p on p.user_id = u.id
                where u.id in (:ids) and p.photo_url <> '' and (u.id = :me or (u.status = 'ACTIVE' and u.onboarded_at is not null and p.visibility in (:open)
                  and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))))""")
                .param("ids", ids).param("me", me).param("open", viewer == null ? List.of("PUBLIC") : List.of("PUBLIC", "MEMBERS")).query(MemberPhoto.class).list();
    }

    /**
     * People whose skills complete this member's own, first those who can help each other. Hidden skills are never used, and
     * nobody is suggested who is already working with them. Starts from the shared skills, so it never reads every member.
     */
    public List<Match> matches(Caller.Account me) {
        var rows = db.sql("""
                with fit as (
                  select a.user_id, count(*) filter (where a.kind = 'OFFERS') as helps_me, count(*) filter (where a.kind = 'NEEDS') as i_help
                  from user_skill b join user_skill a on a.skill_id = b.skill_id and a.kind <> b.kind and a.user_id <> :me
                  where b.user_id = :me group by a.user_id
                )
                select id, display_name, headline, skills_visibility from (
                  select u.id, u.display_name, p.headline, coalesce(v.visibility, 'MEMBERS') as skills_visibility, u.created_at, fit.helps_me, fit.i_help,
                    (select count(*) from user_field a join user_field b on b.field_id = a.field_id and b.user_id = :me where a.user_id = u.id)
                      + (select count(*) from user_subtopic a join user_subtopic b on b.subtopic_id = a.subtopic_id and b.user_id = :me where a.user_id = u.id) as shared
                  from fit join app_user u on u.id = fit.user_id join profile p on p.user_id = u.id
                  left join profile_section_visibility v on v.user_id = u.id and v.section = 'SKILLS'
                  where u.status = 'ACTIVE' and u.onboarded_at is not null and p.discoverable and p.visibility in ('PUBLIC', 'MEMBERS')
                    and coalesce(v.visibility, 'MEMBERS') in ('PUBLIC', 'MEMBERS')
                    and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me))
                    and not exists (select 1 from collaboration_request r where r.status = 'ACCEPTED' and ((r.from_id = :me and r.to_id = u.id) or (r.from_id = u.id and r.to_id = :me))
                      and (select count(*) from workspace_member m where m.workspace_id = r.workspace_id and m.user_id in (:me, u.id)) = 2)
                ) c
                order by (helps_me > 0 and i_help > 0) desc, 3 * helps_me + 2 * i_help + shared desc, created_at desc, id limit 12""")
                .param("me", me.id()).query(CardRow.class).list();
        var offers = skills(me.id(), "OFFERS").stream().map(Named::name).toList();
        var needs = skills(me.id(), "NEEDS").stream().map(Named::name).toList();
        var fields = db.sql("select field_id from user_field where user_id = ?").param(me.id()).query(UUID.class).list();
        return cards(rows, me).stream().map(c -> new Match(c, c.offers().stream().filter(needs::contains).toList(), c.needs().stream().filter(offers::contains).toList(),
                c.fields().stream().filter(f -> fields.contains(f.id())).map(FieldRef::name).toList())).toList();
    }

    /** One of them asked, the other said yes, and neither has left the workspace that opened. */
    private boolean connected(UUID a, UUID b) {
        return db.sql("""
                select exists (select 1 from collaboration_request r where r.status = 'ACCEPTED' and ((r.from_id = ? and r.to_id = ?) or (r.from_id = ? and r.to_id = ?))
                  and (select count(*) from workspace_member m where m.workspace_id = r.workspace_id and m.user_id in (?, ?)) = 2)""")
                .params(a, b, b, a, a, b).query(Boolean.class).single();
    }

    public boolean blocked(UUID a, UUID b) {
        return db.sql("select exists (select 1 from user_block where (user_id = ? and blocked_id = ?) or (user_id = ? and blocked_id = ?))")
                .params(a, b, b, a).query(Boolean.class).single();
    }

    private Map<Section, Visibility> sections(UUID id) {
        var map = new EnumMap<Section, Visibility>(Section.class);
        for (Section s : Section.values()) map.put(s, Visibility.MEMBERS);
        db.sql("select section, visibility from profile_section_visibility where user_id = ?").param(id).query(SectionRow.class).list()
                .forEach(r -> map.put(Section.valueOf(r.section), Visibility.valueOf(r.visibility)));
        return map;
    }

    private List<Identity> identities(UUID id) {
        return db.sql("""
                select t.code, t.name, t.category_code, t.dashboard, ui.is_primary as "primary"
                from user_identity ui join identity_type t on t.code = ui.identity_code
                where ui.user_id = ? order by ui.is_primary desc, t.sort_order""").param(id).query(Identity.class).list();
    }

    private List<Named> skills(UUID id, String kind) {
        return db.sql("select s.id, s.name from user_skill us join skill s on s.id = us.skill_id where us.user_id = ? and us.kind = ? order by s.name")
                .params(id, kind).query(Named.class).list();
    }

    List<Publication> publications(UUID id) {
        return db.sql("select id, title, authors, venue, year, url, kind, summary from user_publication where user_id = ? order by coalesce(year, 0) desc, created_at desc")
                .param(id).query(Publication.class).list();
    }

    List<Achievement> achievements(UUID id) {
        return db.sql("select id, title, description, year from user_achievement where user_id = ? order by coalesce(year, 0) desc, created_at desc")
                .param(id).query(Achievement.class).list();
    }
}
