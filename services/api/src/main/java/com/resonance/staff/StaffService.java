package com.resonance.staff;

import static com.resonance.staff.StaffDtos.*;

import com.resonance.accounts.AppUsers;
import com.resonance.common.ApiException;
import com.resonance.common.AuditLog;
import com.resonance.common.Page;
import com.resonance.common.ResonanceProperties;
import com.resonance.common.Time;
import com.resonance.common.Tokens;
import com.resonance.outbox.InvitationMail;
import com.resonance.security.Access;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class StaffService {
    private static final int INVITE_HOURS = 48;

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final AuditLog audit;
    private final AppUsers users;
    private final InvitationMail mail;
    private final ResonanceProperties properties;

    public StaffService(Access access, JdbcClient db, Time time, AuditLog audit, AppUsers users, InvitationMail mail, ResonanceProperties properties) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.audit = audit;
        this.users = users;
        this.mail = mail;
        this.properties = properties;
    }

    // ------------------------------------------------------------------ staff

    @Transactional(readOnly = true)
    public StaffList staff() {
        var me = access.staff("STAFF_MANAGE");
        return new StaffList(
                db.sql("""
                        select u.id as user_id, u.display_name, u.email, r.code as role_code, r.name as role_name, r.rank, ur.granted_at,
                               exists (select 1 from staff_mfa m where m.user_id = u.id and m.confirmed_at is not null) as mfa_enrolled
                        from user_platform_role ur join app_user u on u.id = ur.user_id join platform_role r on r.code = ur.role_code
                        order by r.rank desc, u.display_name limit 200""").query(StaffMember.class).list(),
                db.sql("select id, email, role_code, expires_at from staff_invitation where status = 'PENDING' and expires_at > ? order by created_at desc limit 100").param(time.now()).query(StaffInvitation.class).list(),
                db.sql("select code, name, description from platform_role where rank < ? order by rank desc").param(me.rank()).query(RoleOption.class).list());
    }

    /** The only way to become staff apart from the founder script. Nobody can grant a role equal to or above their own. */
    public StaffInvited invite(StaffInviteInput in) {
        var me = access.staffRecently("STAFF_MANAGE");
        int rank = db.sql("select rank from platform_role where code = ?").param(in.roleCode()).query(Integer.class).optional()
                .orElseThrow(() -> ApiException.invalid("BAD_ROLE", "Choose a role from the list."));
        if (rank >= me.rank()) throw ApiException.forbidden("NOT_ALLOWED", "You can only grant roles below your own.");
        String email = in.email().strip().toLowerCase(Locale.ROOT);
        db.sql("update staff_invitation set status = 'REVOKED' where email = ? and role_code = ? and status = 'PENDING'").params(email, in.roleCode()).update();
        UUID id = UUID.randomUUID();
        String token = Tokens.random();
        var now = time.now();
        db.sql("insert into staff_invitation (id, email, role_code, token_hash, invited_by, created_at, expires_at) values (?, ?, ?, ?, ?, ?, ?)")
                .params(id, email, in.roleCode(), Tokens.sha256(token), me.id(), now, now.plusHours(INVITE_HOURS)).update();
        audit.record(me.id(), "STAFF_INVITED", "STAFF_INVITATION", id, "", "role=" + in.roleCode());
        // The token sits after '#', so it is never sent to a web server or written to its logs.
        String link = properties.webOrigin().split(",")[0] + "/staff-invite#" + token;
        boolean emailed = mail.send(email, "Your Resonance staff invitation", "You have been invited to help run Resonance.\n\nOpen this link within " + INVITE_HOURS + " hours and sign in with this email address:\n" + link);
        return new StaffInvited(id, link, now.plusHours(INVITE_HOURS), emailed);
    }

    public void revokeInvitation(UUID id) {
        var me = access.staffRecently("STAFF_MANAGE");
        int n = db.sql("update staff_invitation i set status = 'REVOKED' from platform_role r where r.code = i.role_code and r.rank < ? and i.id = ? and i.status = 'PENDING'").params(me.rank(), id).update();
        if (n == 0) throw ApiException.notFound("That invitation");
        audit.record(me.id(), "STAFF_INVITATION_REVOKED", "STAFF_INVITATION", id, "", "");
    }

    /** Needs both the token and a confirmed email that matches. Using the admin area then needs an authenticator too. */
    public void accept(String token) {
        var me = access.member();
        record Row(UUID id, String roleCode, UUID invitedBy) {}
        var i = db.sql("select id, role_code, invited_by from staff_invitation where token_hash = ? and status = 'PENDING' and expires_at > ? and email = lower(?) for update")
                .params(Tokens.sha256(token), time.now(), access.caller().identity().email()).query(Row.class).optional()
                .orElseThrow(() -> ApiException.notFound("An open staff invitation for your email address"));
        db.sql("update staff_invitation set status = 'ACCEPTED' where id = ?").param(i.id).update();
        db.sql("insert into user_platform_role values (?, ?, ?, ?) on conflict do nothing").params(java.util.Arrays.asList(me.id(), i.roleCode, i.invitedBy, time.now())).update();
        audit.record(me.id(), "STAFF_ROLE_ACCEPTED", "USER", me.id(), "", "role=" + i.roleCode + " invitation=" + i.id);
    }

    public void removeRole(UUID userId, String roleCode, String reason) {
        var me = access.staffRecently("STAFF_MANAGE");
        int n = db.sql("delete from user_platform_role ur using platform_role r where r.code = ur.role_code and ur.user_id = ? and ur.role_code = ? and r.rank < ?").params(userId, roleCode, me.rank()).update();
        if (n == 0) throw ApiException.forbidden("NOT_ALLOWED", "You can only remove roles below your own.");
        db.sql("delete from staff_session where user_id = ?").param(userId).update();
        audit.record(me.id(), "STAFF_ROLE_REMOVED", "USER", userId, reason, "role=" + roleCode);
    }

    /** For staff who lost both their authenticator and recovery codes. Someone above them must do it. */
    public void resetMfa(UUID userId, String reason) {
        var me = access.staffRecently("STAFF_MANAGE");
        if (rankOf(userId) >= me.rank()) throw ApiException.forbidden("NOT_ALLOWED", "You can only do this for staff below your own role.");
        db.sql("delete from staff_mfa where user_id = ?").param(userId).update();
        db.sql("delete from staff_session where user_id = ?").param(userId).update();
        audit.record(me.id(), "STAFF_MFA_RESET", "USER", userId, reason, "");
    }

    // ------------------------------------------------------------------ accounts

    @Transactional(readOnly = true)
    public Page<AccountRow> accounts(String q, String status, int page) {
        access.staff("ACCOUNTS_VIEW");
        var args = new HashMap<String, Object>();
        String sql = """
                select u.id, u.display_name, u.email, u.email_verified, u.status, u.suspended_reason, u.created_at, u.last_seen_at,
                       (select string_agg(r.name, ', ' order by r.rank desc) from user_platform_role ur join platform_role r on r.code = ur.role_code where ur.user_id = u.id) as roles
                from app_user u where true""";
        if (q != null && !q.isBlank()) {
            sql += " and (u.display_name ilike :q or u.email ilike :q)";
            args.put("q", Page.contains(q));
        }
        if (status != null && !status.isBlank()) {
            sql += " and u.status = :status";
            args.put("status", status);
        }
        args.put("limit", Page.SIZE + 1);
        args.put("offset", Page.offset(page));
        return Page.of(db.sql(sql + " order by u.created_at desc, u.id limit :limit offset :offset").params(args).query(AccountRow.class).list(), page);
    }

    public void suspend(UUID userId, String reason) {
        var me = access.staffRecently("ACCOUNTS_SUSPEND");
        if (me.id().equals(userId) || rankOf(userId) >= me.rank()) throw ApiException.forbidden("NOT_ALLOWED", "You cannot suspend this account.");
        var user = users.findById(userId).orElseThrow(() -> ApiException.notFound("That account"));
        if (user.status().equals("SUSPENDED")) return;
        user.suspend(reason);
        users.flush();
        db.sql("delete from staff_session where user_id = ?").param(userId).update();
        // Their sign-in stays open on purpose: it can only read the reason, export, appeal or delete. Access.member() refuses the rest.
        audit.record(me.id(), "ACCOUNT_SUSPENDED", "USER", userId, reason, "");
    }

    public void reinstate(UUID userId, String reason) {
        var me = access.staffRecently("ACCOUNTS_SUSPEND");
        reinstate(me.id(), userId, reason);
    }

    public void reinstate(UUID actor, UUID userId, String reason) {
        var user = users.findById(userId).orElseThrow(() -> ApiException.notFound("That account"));
        if (user.status().equals("ACTIVE")) return;
        user.reinstate();
        users.flush();
        audit.record(actor, "ACCOUNT_REINSTATED", "USER", userId, reason, "");
    }

    private int rankOf(UUID userId) {
        return db.sql("select coalesce(max(r.rank), 0) from user_platform_role ur join platform_role r on r.code = ur.role_code where ur.user_id = ?").param(userId).query(Integer.class).single();
    }

    // ------------------------------------------------------------------ figures

    @Transactional(readOnly = true)
    public Queues queues() {
        var me = access.staffBeforeMfa();
        access.staff(me.permissions().iterator().next());
        return new Queues(
                me.permissions().contains("REPORTS_REVIEW") ? count("select count(*) from report where status = 'OPEN'") : 0,
                me.permissions().contains("APPEALS_DECIDE") ? count("select count(*) from appeal where status = 'OPEN'") : 0,
                me.permissions().contains("VERIFICATION_DECIDE") ? count("select count(*) from verification_request where status = 'PENDING'") : 0,
                me.permissions().contains("TERMS_REVIEW") ? count("select (select count(*) from research_field where status = 'PENDING') + (select count(*) from subtopic where status = 'PENDING') + (select count(*) from skill where status = 'PENDING')") : 0);
    }

    @Transactional(readOnly = true)
    public Figures figures(LocalDate from, LocalDate to) {
        access.staff("FIGURES_VIEW");
        LocalDate today = time.now().toLocalDate();
        LocalDate end = to == null ? today : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end) || start.isBefore(end.minusDays(366))) throw ApiException.invalid("BAD_RANGE", "Choose a range of up to one year.");
        return new Figures(
                count("select count(*) from app_user"),
                count("select count(*) from app_user where email_verified"),
                count("select count(distinct user_id) from user_badge"),
                count("select count(*) from daily_activity where day = ?", today),
                count("select count(distinct user_id) from daily_activity where day > ?", today.minusDays(30)),
                count("select count(*) from app_user where (created_at at time zone 'UTC')::date between ? and ?", start, end),
                count("select count(*) from app_user where status = 'SUSPENDED'"),
                count("select count(*) from organisation"),
                count("select count(*) from organisation where verified_at is not null"),
                count("select count(*) from project"),
                count("select count(*) from workspace w where (select count(*) from workspace_member m where m.workspace_id = w.id) > 1"),
                count("select count(*) from user_publication"),
                count("select count(*) from post"),
                count("select count(*) from opportunity"),
                // Presence is written at most every 15 minutes, so this is as close to "now" as is honest.
                count("select count(*) from app_user where last_seen_at > ?", time.now().minusMinutes(16)),
                counts("""
                        select to_char(d.day, 'YYYY-MM-DD') as name, count(u.id) as count
                        from generate_series(?::date, ?::date, interval '1 day') as d(day)
                        left join app_user u on (u.created_at at time zone 'UTC')::date = d.day::date group by d.day order by d.day""", start, end),
                counts("select coalesce(country, '') as name, count(*) as count from profile group by country order by 2 desc, 1 limit 250"),
                counts("select f.name, count(*) as count from user_field uf join research_field f on f.id = uf.field_id group by f.name order by 2 desc, 1 limit 50"),
                counts("select t.name, count(*) as count from user_identity ui join identity_type t on t.code = ui.identity_code group by t.name order by 2 desc, 1"),
                counts("select t.name, count(*) as count from organisation o join organisation_type t on t.code = o.type_code group by t.name order by 2 desc, 1"),
                counts("select s.name, count(*) as count from project p join project_stage s on s.code = p.stage group by s.name order by 2 desc, 1 limit 50"));
    }

    @Transactional(readOnly = true)
    public List<AuditLog.Entry> auditPage(int page) {
        access.staff("AUDIT_VIEW");
        return audit.page(page);
    }

    @Transactional(readOnly = true)
    public Long auditBreak() {
        access.staff("AUDIT_VIEW");
        return audit.firstBrokenEntry();
    }

    private long count(String sql, Object... args) { return db.sql(sql).params(List.of(args)).query(Long.class).single(); }
    private List<Count> counts(String sql, Object... args) { return db.sql(sql).params(List.of(args)).query(Count.class).list(); }
}
