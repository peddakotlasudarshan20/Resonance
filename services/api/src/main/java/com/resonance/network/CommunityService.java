package com.resonance.network;

import static com.resonance.network.NetworkDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.AuditLog;
import com.resonance.common.Page;
import com.resonance.common.Time;
import com.resonance.security.Access;
import java.util.HashMap;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Open discussion for members, by field. Anyone in good standing may read and write; joining puts it in your feed. */
@Service
public class CommunityService {
    static final int POSTS_A_DAY = 20;
    static final int COMMENTS_A_DAY = 200;
    /** A suspended author disappears, and a block works in both directions. Expects the author as "u". */
    static final String SEEN = " u.status = 'ACTIVE' and not exists (select 1 from user_block b where (b.user_id = :me and b.blocked_id = u.id) or (b.user_id = u.id and b.blocked_id = :me)) ";
    static final String POST = """
            select p.id, c.slug as community_slug, c.name as community_name, p.kind, p.title, p.body, p.link, p.author_id, u.display_name as author_name,
                   (select count(*) from post_vote v where v.post_id = p.id)::int as votes, (select count(*) from post_comment x where x.post_id = p.id)::int as comments,
                   exists (select 1 from post_vote v where v.post_id = p.id and v.user_id = :me) as voted, p.author_id = :me as mine, p.created_at
            from post p join community c on c.id = p.community_id join app_user u on u.id = p.author_id where""" + SEEN;
    private static final UUID NOBODY = new UUID(0, 0);

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final Notifier notifier;
    private final AuditLog audit;

    public CommunityService(Access access, JdbcClient db, Time time, Notifier notifier, AuditLog audit) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.notifier = notifier;
        this.audit = audit;
    }

    /** The list is public. What is written inside is for members. */
    @Transactional(readOnly = true)
    public List<Community> communities() {
        var viewer = access.memberOrNull();
        return db.sql("""
                select c.id, c.slug, c.name, c.description, f.slug as field_slug,
                       (select count(*) from community_member m where m.community_id = c.id)::int as members,
                       (select count(*) from post p where p.community_id = c.id)::int as posts,
                       exists (select 1 from community_member m where m.community_id = c.id and m.user_id = :me) as joined
                from community c left join research_field f on f.id = c.field_id order by joined desc, members desc, c.name""")
                .param("me", viewer == null ? NOBODY : viewer.id()).query(Community.class).list();
    }

    @Transactional
    public void join(UUID id, boolean in) {
        var me = access.member().id();
        if (!db.sql("select exists (select 1 from community where id = ?)").param(id).query(Boolean.class).single()) throw ApiException.notFound("That community");
        if (in) db.sql("insert into community_member values (?, ?, ?) on conflict do nothing").params(id, me, time.now()).update();
        else db.sql("delete from community_member where community_id = ? and user_id = ?").params(id, me).update();
    }

    @Transactional(readOnly = true)
    public Page<PostCard> posts(String community, String q, String kind, boolean top, int page) {
        var args = new HashMap<String, Object>();
        args.put("me", access.member().id());
        var sql = new StringBuilder(POST);
        if (community != null && !community.isBlank()) { sql.append(" and c.slug = :community"); args.put("community", community); }
        if (kind != null && !kind.isBlank()) { sql.append(" and p.kind = :kind"); args.put("kind", kind); }
        if (q != null && !q.isBlank()) { sql.append(" and (p.title ilike :q or p.body ilike :q)"); args.put("q", Page.contains(q)); }
        sql.append(top ? " order by votes desc, p.created_at desc, p.id" : " order by p.created_at desc, p.id").append(" limit :limit offset :offset");
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        return Page.of(db.sql(sql.toString()).params(args).query(PostCard.class).list(), page);
    }

    @Transactional(readOnly = true)
    public PostView post(UUID id) {
        var me = access.member().id();
        return new PostView(card(id, me), db.sql("""
                select x.id, x.author_id, u.display_name as author_name, x.body, (select count(*) from comment_vote v where v.comment_id = x.id)::int as votes,
                       exists (select 1 from comment_vote v where v.comment_id = x.id and v.user_id = :me) as voted, x.author_id = :me as mine, x.created_at
                from post_comment x join app_user u on u.id = x.author_id where x.post_id = :id and""" + SEEN + "order by votes desc, x.created_at, x.id limit 500")
                .param("me", me).param("id", id).query(Comment.class).list());
    }

    @Transactional
    public UUID write(PostInput in) {
        var me = access.member().id();
        if (!db.sql("select exists (select 1 from community where id = ?)").param(in.communityId()).query(Boolean.class).single()) throw ApiException.notFound("That community");
        limit("post", me, POSTS_A_DAY);
        var id = UUID.randomUUID();
        db.sql("insert into post values (?, ?, ?, ?, ?, ?, ?, ?)").params(id, in.communityId(), me, in.kind().name(), in.title().strip(), in.body().strip(), in.link(), time.now()).update();
        join(in.communityId(), true);
        return id;
    }

    @Transactional
    public void comment(UUID post, CommentInput in) {
        var me = access.member().id();
        var p = card(post, me);
        limit("post_comment", me, COMMENTS_A_DAY);
        db.sql("insert into post_comment values (?, ?, ?, ?, ?)").params(UUID.randomUUID(), post, me, in.body().strip(), time.now()).update();
        notifier.tell(List.of(p.authorId()), "COMMENT", me, p.title(), "/app/communities/posts/" + post);
    }

    @Transactional
    public void votePost(UUID id, boolean up) {
        var me = access.member().id();
        var p = card(id, me);
        if (p.mine()) throw ApiException.conflict("OWN", "You cannot vote for your own post.");
        if (up) db.sql("insert into post_vote values (?, ?) on conflict do nothing").params(id, me).update();
        else db.sql("delete from post_vote where post_id = ? and user_id = ?").params(id, me).update();
    }

    @Transactional
    public void voteComment(UUID id, boolean up) {
        var me = access.member().id();
        var author = db.sql("select u.id from post_comment x join app_user u on u.id = x.author_id where x.id = :id and" + SEEN).param("id", id).param("me", me)
                .query(UUID.class).optional().orElseThrow(() -> ApiException.notFound("That comment"));
        if (author.equals(me)) throw ApiException.conflict("OWN", "You cannot vote for your own comment.");
        if (up) db.sql("insert into comment_vote values (?, ?) on conflict do nothing").params(id, me).update();
        else db.sql("delete from comment_vote where comment_id = ? and user_id = ?").params(id, me).update();
    }

    @Transactional
    public void deletePost(UUID id) {
        if (db.sql("delete from post where id = ? and author_id = ?").params(id, access.member().id()).update() == 0) throw ApiException.notFound("Your post");
    }

    @Transactional
    public void deleteComment(UUID id) {
        if (db.sql("delete from post_comment where id = ? and author_id = ?").params(id, access.member().id()).update() == 0) throw ApiException.notFound("Your comment");
    }

    /** A moderator takes down a post. The reason is kept in the log, and the author is told. */
    @Transactional
    public void remove(UUID id, String reason) {
        var staff = access.staffRecently("REPORTS_REVIEW");
        var p = card(id, staff.id());
        db.sql("delete from post where id = ?").param(id).update();
        audit.record(staff.id(), "POST_REMOVED", "USER", p.authorId(), reason, "post=" + id);
        notifier.tell(List.of(p.authorId()), "POST_REMOVED", null, p.title(), "/guidelines");
    }

    private PostCard card(UUID id, UUID me) {
        return db.sql(POST + " and p.id = :id").param("me", me).param("id", id).query(PostCard.class).optional().orElseThrow(() -> ApiException.notFound("That post"));
    }

    private void limit(String table, UUID me, int most) {
        if (db.sql("select count(*) from " + table + " where author_id = ? and created_at > ?").params(me, time.now().minusDays(1)).query(Long.class).single() >= most) {
            throw ApiException.conflict("DAILY_LIMIT", "That is enough for one day. Come back tomorrow.");
        }
    }
}
