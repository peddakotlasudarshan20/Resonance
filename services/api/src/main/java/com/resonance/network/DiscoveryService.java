package com.resonance.network;

import static com.resonance.network.NetworkDtos.*;

import com.resonance.accounts.ProfileReader;
import com.resonance.collaboration.ProjectService;
import com.resonance.common.ApiException;
import com.resonance.common.Page;
import com.resonance.common.Time;
import com.resonance.organisations.OrganisationService;
import com.resonance.security.Access;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Finding things: one search over everything, the papers members wrote, and a feed of what suits you. */
@Service
@Transactional(readOnly = true)
public class DiscoveryService {
    static final int FEED = 30;
    static final int EACH = 5;
    /** Publications belong to the background section of a profile and follow its setting. Expects user "u" and profile "r". */
    private static final String PAPERS_SEEN = CommunityService.SEEN + """
             and u.onboarded_at is not null and r.visibility in ('PUBLIC', 'MEMBERS')
             and not exists (select 1 from profile_section_visibility v where v.user_id = u.id and v.section = 'BACKGROUND' and v.visibility not in ('PUBLIC', 'MEMBERS')) """;

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final ProfileReader people;
    private final ProjectService projects;
    private final OrganisationService organisations;
    private final CommunityService communities;
    private final OpportunityService opportunities;

    public DiscoveryService(Access access, JdbcClient db, Time time, ProfileReader people, ProjectService projects, OrganisationService organisations, CommunityService communities, OpportunityService opportunities) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.people = people;
        this.projects = projects;
        this.organisations = organisations;
        this.communities = communities;
        this.opportunities = opportunities;
    }

    public Page<Paper> papers(String q, String field, int page) {
        var args = new HashMap<String, Object>();
        args.put("me", access.member().id());
        var sql = new StringBuilder("""
                select x.id, x.title, x.authors, x.venue, x.year, x.url, x.kind, x.summary, u.id as member_id, u.display_name as member_name
                from user_publication x join app_user u on u.id = x.user_id join profile r on r.user_id = u.id where""").append(PAPERS_SEEN);
        if (q != null && !q.isBlank()) { sql.append(" and (x.title ilike :q or x.authors ilike :q or x.venue ilike :q or x.summary ilike :q)"); args.put("q", Page.contains(q)); }
        if (field != null && !field.isBlank()) { sql.append(" and exists (select 1 from user_field uf join research_field f on f.id = uf.field_id where uf.user_id = u.id and f.slug = :field)"); args.put("field", field); }
        sql.append(" order by x.created_at desc, x.id limit :limit offset :offset");
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        return Page.of(db.sql(sql.toString()).params(args).query(Paper.class).list(), page);
    }

    public Found search(String q) {
        var me = access.member();
        if (q == null || q.strip().length() < 2) throw ApiException.invalid("TOO_SHORT", "Type at least two letters.");
        return new Found(few(people.search(q, null, null, 0, me)), few(projects.search(q, null, false, 0)), few(papers(q, null, 0)), few(organisations.search(null, q, 0)),
                few(opportunities.search(q, null, null, null, 0)), few(communities.posts(null, q, null, false, 0)));
    }

    /**
     * What is new and close to you: your communities, organisations you follow, and open projects and papers in your fields.
     * Someone who has chosen nothing yet sees the newest of everything, because an empty page helps nobody.
     */
    public List<FeedItem> feed(OffsetDateTime before) {
        var me = access.member().id();
        return db.sql("""
                with mine as (select field_id from user_field where user_id = :me), chosen as (select exists (select 1 from mine) or exists (select 1 from community_member where user_id = :me) as yes)
                select type, id, kind, title, body, link, path, by_name, by_source, source_path, created_at from (
                  select 'POST' as type, p.id, p.kind, p.title, left(p.body, 600) as body, p.link, '/app/communities/posts/' || p.id as path, u.display_name as by_name, c.name as by_source, '/app/communities/' || c.slug as source_path, p.created_at
                  from post p join community c on c.id = p.community_id join app_user u on u.id = p.author_id, chosen
                  where (not chosen.yes or c.field_id in (select field_id from mine) or exists (select 1 from community_member m where m.community_id = c.id and m.user_id = :me)) and""" + CommunityService.SEEN + """
                  union all
                  select 'OPPORTUNITY', x.id, x.kind, x.title, left(x.body, 600), x.link, '/app/opportunities?org=' || o.slug, null, o.name, '/organisations/' || o.slug, x.created_at
                  from opportunity x join organisation o on o.id = x.organisation_id, chosen
                  where o.verified_at is not null and (x.closes_on is null or x.closes_on >= :today)
                    and (not chosen.yes or x.field_id is null or x.field_id in (select field_id from mine) or exists (select 1 from organisation_follow f where f.organisation_id = o.id and f.user_id = :me))
                  union all
                  select 'PROJECT', g.id, s.name, p.title, left(g.body, 600), g.link, '/app/projects/' || p.id, u.display_name, coalesce(f.name, ''), '/app/projects', g.created_at
                  from project_update g join project p on p.id = g.project_id join app_user u on u.id = p.owner_id join project_stage s on s.code = g.stage left join research_field f on f.id = p.field_id, chosen
                  where p.visibility = 'MEMBERS' and (not chosen.yes or p.field_id in (select field_id from mine)) and""" + CommunityService.SEEN + """
                  union all
                  select 'PAPER', x.id, x.kind, x.title, left(x.summary, 600), coalesce(x.url, ''), '/app/people/' || u.id, u.display_name, x.venue, '/app/papers', x.created_at
                  from user_publication x join app_user u on u.id = x.user_id join profile r on r.user_id = u.id, chosen
                  where (not chosen.yes or exists (select 1 from user_field uf where uf.user_id = u.id and uf.field_id in (select field_id from mine))) and""" + PAPERS_SEEN + """
                ) all_of_it where created_at < :before order by created_at desc, id limit :limit""")
                .param("me", me).param("today", time.now().toLocalDate()).param("before", before == null ? time.now().plusMinutes(1) : before).param("limit", FEED).query(FeedItem.class).list();
    }

    private static <T> List<T> few(Page<T> page) { return page.items().stream().limit(EACH).toList(); }
}
