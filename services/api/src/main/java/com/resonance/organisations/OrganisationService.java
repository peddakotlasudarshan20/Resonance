package com.resonance.organisations;

import static com.resonance.organisations.OrgDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.AuditLog;
import com.resonance.common.Countries;
import com.resonance.common.Idempotency;
import com.resonance.common.Page;
import com.resonance.common.ResonanceProperties;
import com.resonance.common.Time;
import com.resonance.outbox.InvitationMail;
import com.resonance.security.Access;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.Locale;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class OrganisationService {
    private static final int INVITE_DAYS = 14;
    private static final int INVITES_PER_DAY = 50;
    private static final int CREATES_PER_DAY = 5;
    private static final String VIEW = """
            select o.id, o.slug, o.name, t.name as type_name, t.category_code, o.country, o.website, o.summary, o.about,
                   o.verified_at, o.verified_basis, m.role as my_role
            from organisation o join organisation_type t on t.code = o.type_code
            left join organisation_member m on m.organisation_id = o.id and m.user_id = :me """;

    /** What a member may do here. Loading it is the permission check: outsiders get "not found". */
    record Seat(UUID orgId, String orgName, UUID userId, OrgRole role, boolean verified) {
        void require(OrgRole least) {
            if (!role.atLeast(least)) throw ApiException.forbidden("NOT_ALLOWED", "Your role in this organisation does not allow that.");
        }
    }

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final Idempotency idempotency;
    private final AuditLog audit;
    private final InvitationMail mail;
    private final ResonanceProperties properties;

    public OrganisationService(Access access, JdbcClient db, Time time, Idempotency idempotency, AuditLog audit, InvitationMail mail, ResonanceProperties properties) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.idempotency = idempotency;
        this.audit = audit;
        this.mail = mail;
        this.properties = properties;
    }

    public OrgView create(CreateInput in, String key) {
        var me = access.member();
        Countries.check(in.country());
        UUID id = idempotency.once(me.id(), "organisation", key, () -> {
            if (db.sql("select 1 from organisation_type where code = ?").param(in.typeCode()).query().listOfRows().isEmpty()) {
                throw ApiException.invalid("BAD_TYPE", "Choose a type from the list.");
            }
            long today = db.sql("select count(*) from organisation o join organisation_member m on m.organisation_id = o.id where m.user_id = ? and m.role = 'OWNER' and o.created_at > ?")
                    .params(me.id(), time.now().minusDays(1)).query(Long.class).single();
            if (today >= CREATES_PER_DAY) throw ApiException.forbidden("DAILY_LIMIT", "You can create " + CREATES_PER_DAY + " organisations a day.");
            UUID org = UUID.randomUUID();
            db.sql("insert into organisation (id, slug, type_code, name, summary, website, country, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)")
                    .params(org, slug(in.name(), org), in.typeCode(), in.name().strip(), in.summary(), in.website(), in.country(), time.now()).update();
            seat(org, me.id(), OrgRole.OWNER);
            return org;
        });
        return db.sql(VIEW + " where o.id = :id").param("me", me.id()).param("id", id).query(OrgView.class).single();
    }

    /** Only verified organisations are listed: anyone can create one, so an unverified name proves nothing. */
    @Transactional(readOnly = true)
    public Page<OrgCard> search(String category, String q, int page) {
        var args = new HashMap<String, Object>();
        String sql = """
                select o.id, o.slug, o.name, t.name as type_name, t.category_code, o.country, o.summary
                from organisation o join organisation_type t on t.code = o.type_code where o.verified_at is not null""";
        if (category != null && !category.isBlank()) {
            sql += " and t.category_code in (:category)";
            args.put("category", java.util.List.of(category.split(",")));
        }
        if (q != null && !q.isBlank()) {
            sql += " and (o.name ilike :q or o.summary ilike :q)";
            args.put("q", Page.contains(q));
        }
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        return Page.of(db.sql(sql + " order by o.name, o.id limit :limit offset :offset").params(args).query(OrgCard.class).list(), page);
    }

    @Transactional(readOnly = true)
    public OrgView view(String slug) {
        var viewer = access.memberOrNull();
        return db.sql(VIEW + " where o.slug = :slug and (o.verified_at is not null or m.role is not null)")
                .param("me", viewer == null ? new UUID(0, 0) : viewer.id()).param("slug", slug)
                .query(OrgView.class).optional().orElseThrow(() -> ApiException.notFound("That organisation"));
    }

    public OrgView update(String slug, UpdateInput in) {
        var s = seat(slug, false);
        s.require(OrgRole.MANAGER);
        Countries.check(in.country());
        String name = in.name().strip();
        // A verified badge vouches for one name, so changing the name means being checked again.
        boolean renamed = !name.equals(s.orgName);
        if (renamed) s.require(OrgRole.ADMIN);
        db.sql("""
                update organisation set name = ?, country = ?, website = ?, summary = ?, about = ?, version = version + 1,
                       verified_at = case when ? then null else verified_at end, verified_basis = case when ? then null else verified_basis end
                where id = ?""")
                .params(name, in.country(), in.website(), in.summary(), in.about(), renamed, renamed, s.orgId).update();
        if (renamed && s.verified) audit.record(s.userId, "ORG_VERIFICATION_LOST", "ORGANISATION", s.orgId, "Name changed", "");
        return view(slug);
    }

    public void delete(String slug) {
        var s = seat(slug, true);
        s.require(OrgRole.OWNER);
        audit.record(s.userId, "ORG_DELETED", "ORGANISATION", s.orgId, "", "");
        db.sql("delete from organisation where id = ?").param(s.orgId).update();
    }

    @Transactional(readOnly = true)
    public Page<OrgMember> members(String slug, int page) {
        var s = seat(slug, false);
        return Page.of(db.sql("""
                select u.id as user_id, u.display_name, m.role, m.title, m.joined_at, m.affiliation_confirmed_at
                from organisation_member m join app_user u on u.id = m.user_id where m.organisation_id = ?
                order by array_position(array['OWNER', 'ADMIN', 'MANAGER', 'MEMBER'], m.role), u.display_name, u.id limit ? offset ?""")
                .params(s.orgId, Page.SIZE + 1, Page.offset(page)).query(OrgMember.class).list(), page);
    }

    public void updateMember(String slug, UUID userId, MemberInput in) {
        var s = seat(slug, true);
        s.require(OrgRole.ADMIN);
        OrgRole current = roleOf(s.orgId, userId);
        // Admins may set their own title, but nobody raises themselves.
        boolean titleOnly = s.userId.equals(userId) && in.role() == current;
        if (!titleOnly && !(s.role.canManage(current) && s.role.canManage(in.role()))) {
            throw ApiException.forbidden("NOT_ALLOWED", "You can only manage roles below your own.");
        }
        if (current == OrgRole.OWNER && in.role() != OrgRole.OWNER) keepAnOwner(s.orgId, userId);
        db.sql("update organisation_member set role = ?, title = ? where organisation_id = ? and user_id = ?")
                .params(in.role().name(), in.title().strip(), s.orgId, userId).update();
        if (in.role() != current) audit.record(s.userId, "ORG_ROLE_CHANGED", "USER", userId, "", "organisation=" + s.orgId + " from=" + current + " to=" + in.role());
    }

    /** Ends access to the organisation. The person's own account is untouched. */
    public void removeMember(String slug, UUID userId) {
        var s = seat(slug, true);
        OrgRole current = roleOf(s.orgId, userId);
        boolean leaving = s.userId.equals(userId);
        if (!leaving && !s.role.canManage(current)) throw ApiException.forbidden("NOT_ALLOWED", "You can only remove people whose role is below your own.");
        if (current == OrgRole.OWNER) keepAnOwner(s.orgId, userId);
        db.sql("delete from organisation_member where organisation_id = ? and user_id = ?").params(s.orgId, userId).update();
        audit.record(s.userId, leaving ? "ORG_LEFT" : "ORG_MEMBER_REMOVED", "USER", userId, "", "organisation=" + s.orgId);
    }

    public void confirmAffiliation(String slug, UUID userId, boolean confirmed) {
        var s = seat(slug, true);
        s.require(OrgRole.ADMIN);
        if (!s.verified) throw ApiException.conflict("NOT_VERIFIED", "The organisation has to be verified before it can confirm people.");
        roleOf(s.orgId, userId);
        db.sql("update organisation_member set affiliation_confirmed_at = ?, affiliation_confirmed_by = ? where organisation_id = ? and user_id = ?")
                .params(java.util.Arrays.asList(confirmed ? time.now() : null, confirmed ? s.userId : null, s.orgId, userId)).update();
        audit.record(s.userId, confirmed ? "AFFILIATION_CONFIRMED" : "AFFILIATION_WITHDRAWN", "USER", userId, "", "organisation=" + s.orgId);
    }

    @Transactional(readOnly = true)
    public Page<Invitation> invitations(String slug, int page) {
        var s = seat(slug, false);
        s.require(OrgRole.MANAGER);
        return Page.of(db.sql("select id, email, role, created_at, expires_at from organisation_invitation where organisation_id = ? and status = 'PENDING' and expires_at > ? order by created_at desc, id limit ? offset ?")
                .params(s.orgId, time.now(), Page.SIZE + 1, Page.offset(page)).query(Invitation.class).list(), page);
    }

    public Invited invite(String slug, InviteInput in) {
        var s = seat(slug, true);
        if (!s.role.canInvite(in.role())) throw ApiException.forbidden("NOT_ALLOWED", "You can only invite people to roles below your own.");
        String email = in.email().strip().toLowerCase(Locale.ROOT);
        if (!db.sql("select 1 from organisation_member m join app_user u on u.id = m.user_id where m.organisation_id = ? and lower(u.email) = ? and u.email_verified")
                .params(s.orgId, email).query().listOfRows().isEmpty()) {
            throw ApiException.conflict("ALREADY_MEMBER", "That person is already in this organisation.");
        }
        long today = db.sql("select count(*) from organisation_invitation where organisation_id = ? and created_at > ?").params(s.orgId, time.now().minusDays(1)).query(Long.class).single();
        if (today >= INVITES_PER_DAY) throw ApiException.forbidden("DAILY_LIMIT", "An organisation can send " + INVITES_PER_DAY + " invitations a day.");
        // A new invitation replaces an open one, but never one a higher role set up.
        var open = db.sql("select role from organisation_invitation where organisation_id = ? and email = ? and status = 'PENDING'").params(s.orgId, email).query(String.class).optional();
        if (open.isPresent() && !s.role.canInvite(OrgRole.valueOf(open.get()))) {
            throw ApiException.conflict("ALREADY_INVITED", "That person already has an invitation to a higher role.");
        }
        db.sql("update organisation_invitation set status = 'REVOKED' where organisation_id = ? and email = ? and status = 'PENDING'").params(s.orgId, email).update();
        UUID id = UUID.randomUUID();
        var now = time.now();
        db.sql("insert into organisation_invitation (id, organisation_id, email, role, invited_by, created_at, expires_at) values (?, ?, ?, ?, ?, ?, ?)")
                .params(id, s.orgId, email, in.role().name(), s.userId, now, now.plusDays(INVITE_DAYS)).update();
        audit.record(s.userId, "ORG_INVITED", "ORGANISATION", s.orgId, "", "invitation=" + id + " role=" + in.role());
        String link = properties.webOrigin().split(",")[0] + "/invite/" + id;
        boolean emailed = mail.send(email, s.orgName + " invited you to Resonance",
                s.orgName + " invited you to join its workspace on Resonance.\n\nOpen this link and sign in with this email address:\n" + link + "\n\nThe invitation ends in " + INVITE_DAYS + " days. If you were not expecting it, ignore this message.");
        return new Invited(new Invitation(id, email, in.role(), now, now.plusDays(INVITE_DAYS)), link, emailed);
    }

    public void revokeInvitation(String slug, UUID id) {
        var s = seat(slug, true);
        var role = db.sql("select role from organisation_invitation where id = ? and organisation_id = ? and status = 'PENDING'").params(id, s.orgId).query(String.class).optional()
                .orElseThrow(() -> ApiException.notFound("That invitation"));
        if (!s.role.canInvite(OrgRole.valueOf(role))) throw ApiException.forbidden("NOT_ALLOWED", "Your role in this organisation does not allow that.");
        db.sql("update organisation_invitation set status = 'REVOKED' where id = ?").param(id).update();
    }

    /** The invitation belongs to an address, so only the person who has confirmed that address can answer it. */
    public Joined answer(UUID id, boolean accept) {
        var me = access.member();
        record Row(UUID organisationId, String slug, String role) {}
        var i = db.sql("""
                select i.organisation_id, o.slug, i.role from organisation_invitation i join organisation o on o.id = i.organisation_id
                where i.id = ? and i.status = 'PENDING' and i.expires_at > ? and i.email = lower(?) for update of i""")
                .params(id, time.now(), access.caller().identity().email()).query(Row.class).optional()
                .orElseThrow(() -> ApiException.notFound("An open invitation for your email address"));
        db.sql("update organisation_invitation set status = ? where id = ?").params(accept ? "ACCEPTED" : "DECLINED", id).update();
        if (accept) {
            seat(i.organisationId, me.id(), OrgRole.valueOf(i.role));
            audit.record(me.id(), "ORG_JOINED", "ORGANISATION", i.organisationId, "", "role=" + i.role);
        }
        return new Joined(i.slug);
    }

    private void seat(UUID org, UUID user, OrgRole role) {
        db.sql("insert into organisation_member (organisation_id, user_id, role, joined_at) values (?, ?, ?, ?) on conflict do nothing")
                .params(org, user, role.name(), time.now()).update();
    }

    /** `lock` serialises changes to one organisation's members, so two owners cannot demote each other at once. */
    Seat seat(String slug, boolean lock) {
        var me = access.member();
        if (lock) db.sql("select id from organisation where slug = ? for update").param(slug).query().listOfRows();
        return db.sql("select o.id as org_id, o.name as org_name, m.user_id, m.role, o.verified_at is not null as verified from organisation o join organisation_member m on m.organisation_id = o.id where o.slug = ? and m.user_id = ?")
                .params(slug, me.id()).query(Seat.class).optional().orElseThrow(() -> ApiException.notFound("That organisation"));
    }

    private OrgRole roleOf(UUID org, UUID user) {
        return db.sql("select role from organisation_member where organisation_id = ? and user_id = ?").params(org, user).query(String.class).optional()
                .map(OrgRole::valueOf).orElseThrow(() -> ApiException.notFound("That member"));
    }

    private void keepAnOwner(UUID org, UUID leaving) {
        if (db.sql("select 1 from organisation_member where organisation_id = ? and role = 'OWNER' and user_id <> ?").params(org, leaving).query().listOfRows().isEmpty()) {
            throw ApiException.conflict("LAST_OWNER", "An organisation needs at least one owner. Make someone else an owner first.");
        }
    }

    private static String slug(String name, UUID id) {
        String s = Normalizer.normalize(name, Normalizer.Form.NFD).toLowerCase(Locale.ROOT).replaceAll("\\p{M}", "")
                .replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        s = s.length() > 50 ? s.substring(0, 50).replaceAll("-$", "") : s;
        // The suffix keeps names from being claimed: an address never implies who an organisation is.
        return (s.isEmpty() ? "org" : s) + "-" + id.toString().substring(0, 6);
    }
}
