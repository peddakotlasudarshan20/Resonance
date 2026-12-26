package com.resonance.trust;

import static com.resonance.trust.TrustDtos.*;

import com.resonance.accounts.ReferenceController.TermKind;
import com.resonance.common.ApiException;
import com.resonance.common.AuditLog;
import com.resonance.common.Page;
import com.resonance.common.Time;
import com.resonance.security.Access;
import com.resonance.staff.StaffDtos.Decision;
import com.resonance.staff.StaffService;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Verification, reports, appeals and new terms: the four queues people decide, never software. */
@Service
@Transactional
public class TrustService {
    private static final int REPORTS_PER_DAY = 20;

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final AuditLog audit;
    private final StaffService staff;

    public TrustService(Access access, JdbcClient db, Time time, AuditLog audit, StaffService staff) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.audit = audit;
        this.staff = staff;
    }

    // ------------------------------------------------------------------ verification

    @Transactional(readOnly = true)
    public List<MyVerification> myVerification() {
        return db.sql("select id, kind, status, decision_note, created_at from verification_request where user_id = ? order by created_at desc limit 50").param(access.member().id()).query(MyVerification.class).list();
    }

    public void requestPerson(PersonVerificationInput in) {
        var me = access.member();
        insertRequest(in.kind().name(), me.id(), null, me.id(), in.note(), in.url());
    }

    public void requestOrganisation(String slug, EvidenceInput in) {
        var me = access.member();
        record Row(UUID id, String role, boolean verified) {}
        var org = db.sql("select o.id, m.role, o.verified_at is not null as verified from organisation o join organisation_member m on m.organisation_id = o.id where o.slug = ? and m.user_id = ?")
                .params(slug, me.id()).query(Row.class).optional().orElseThrow(() -> ApiException.notFound("That organisation"));
        if (!List.of("OWNER", "ADMIN").contains(org.role)) throw ApiException.forbidden("NOT_ALLOWED", "Only an owner or administrator can ask for verification.");
        if (org.verified) throw ApiException.conflict("ALREADY_VERIFIED", "This organisation is already verified.");
        insertRequest("ORGANISATION", null, org.id, me.id(), in.note(), in.url());
    }

    private void insertRequest(String kind, UUID user, UUID org, UUID by, String note, String url) {
        try {
            db.sql("insert into verification_request (id, kind, user_id, organisation_id, requested_by, evidence_note, evidence_url, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)")
                    .params(Arrays.asList(UUID.randomUUID(), kind, user, org, by, note.strip(), url, time.now())).update();
        } catch (DuplicateKeyException e) {
            throw ApiException.conflict("ALREADY_WAITING", "A request like this is already waiting to be checked.");
        }
    }

    @Transactional(readOnly = true)
    public Page<VerificationItem> verificationQueue(int page) {
        access.staff("VERIFICATION_DECIDE");
        return Page.of(db.sql("""
                select v.id, v.kind, coalesce(o.name, u.display_name) as subject, r.email, v.evidence_note, v.evidence_url, v.created_at
                from verification_request v left join organisation o on o.id = v.organisation_id left join app_user u on u.id = v.user_id left join app_user r on r.id = v.requested_by
                where v.status = 'PENDING' order by v.created_at, v.id limit ? offset ?""").params(Page.SIZE + 1, Page.offset(page)).query(VerificationItem.class).list(), page);
    }

    public void decideVerification(UUID id, Decision d) {
        var me = access.staffRecently("VERIFICATION_DECIDE");
        record Row(String kind, UUID userId, UUID organisationId) {}
        var v = db.sql("select kind, user_id, organisation_id from verification_request where id = ? and status = 'PENDING' for update").param(id).query(Row.class).optional()
                .orElseThrow(() -> ApiException.notFound("That request"));
        boolean own = me.id().equals(v.userId) || (v.organisationId != null
                && !db.sql("select 1 from organisation_member where organisation_id = ? and user_id = ?").params(v.organisationId, me.id()).query().listOfRows().isEmpty());
        if (own) throw ApiException.forbidden("OWN_REQUEST", "Someone else has to check this: it is about you or your organisation.");
        var now = time.now();
        db.sql("update verification_request set status = ?, decision_note = ?, decided_by = ?, decided_at = ? where id = ?")
                .params(d.approve() ? "APPROVED" : "DECLINED", d.note().strip(), me.id(), now, id).update();
        if (d.approve()) {
            if (v.organisationId != null) {
                db.sql("update organisation set verified_at = ?, verified_basis = ? where id = ?").params(now, d.note().strip(), v.organisationId).update();
            } else {
                db.sql("insert into user_badge values (?, ?, ?, ?) on conflict (user_id, kind) do update set checked_at = excluded.checked_at, basis = excluded.basis")
                        .params(v.userId, v.kind, now, d.note().strip()).update();
            }
        }
        audit.record(me.id(), d.approve() ? "VERIFICATION_APPROVED" : "VERIFICATION_DECLINED", v.organisationId != null ? "ORGANISATION" : "USER",
                v.organisationId != null ? v.organisationId : v.userId, d.note().strip(), "kind=" + v.kind + " request=" + id);
    }

    // ------------------------------------------------------------------ reports

    public void report(ReportInput in) {
        var me = access.member();
        if ((in.userId() == null) == (in.organisationId() == null)) throw ApiException.invalid("ONE_SUBJECT", "Report one person or one organisation.");
        if (me.id().equals(in.userId())) throw ApiException.invalid("SELF", "You cannot report yourself.");
        boolean exists = in.userId() != null
                ? !db.sql("select 1 from app_user where id = ?").param(in.userId()).query().listOfRows().isEmpty()
                : !db.sql("select 1 from organisation where id = ?").param(in.organisationId()).query().listOfRows().isEmpty();
        if (!exists) throw ApiException.notFound("What you are reporting");
        long today = db.sql("select count(*) from report where reporter_id = ? and created_at > ?").params(me.id(), time.now().minusDays(1)).query(Long.class).single();
        if (today >= REPORTS_PER_DAY) throw ApiException.forbidden("DAILY_LIMIT", "You can send " + REPORTS_PER_DAY + " reports a day. For anything urgent, email us.");
        db.sql("insert into report (id, reporter_id, subject_user_id, subject_org_id, reason, details, created_at) values (?, ?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(UUID.randomUUID(), me.id(), in.userId(), in.organisationId(), in.reason().name(), in.details().strip(), time.now())).update();
    }

    @Transactional(readOnly = true)
    public Page<ReportItem> reportQueue(int page) {
        access.staff("REPORTS_REVIEW");
        return Page.of(db.sql("""
                select r.id, r.reason, r.details, r.subject_user_id, r.subject_org_id, coalesce(s.display_name, o.name) as subject, p.display_name as reporter, r.created_at
                from report r left join app_user s on s.id = r.subject_user_id left join organisation o on o.id = r.subject_org_id left join app_user p on p.id = r.reporter_id
                where r.status = 'OPEN' order by r.created_at, r.id limit ? offset ?""").params(Page.SIZE + 1, Page.offset(page)).query(ReportItem.class).list(), page);
    }

    /** `approve` means the report was right and something was done about it. */
    public void resolveReport(UUID id, Decision d) {
        var me = access.staff("REPORTS_REVIEW");
        int n = db.sql("update report set status = ?, resolution = ?, resolved_by = ?, resolved_at = ? where id = ? and status = 'OPEN'")
                .params(d.approve() ? "RESOLVED" : "DISMISSED", d.note().strip(), me.id(), time.now(), id).update();
        if (n == 0) throw ApiException.notFound("That report");
        audit.record(me.id(), d.approve() ? "REPORT_RESOLVED" : "REPORT_DISMISSED", "REPORT", id, d.note().strip(), "");
    }

    // ------------------------------------------------------------------ appeals

    @Transactional(readOnly = true)
    public List<MyAppeal> myAppeals() {
        return db.sql("select message, status, decision, created_at from appeal where user_id = ? order by created_at desc limit 20").param(access.account().id()).query(MyAppeal.class).list();
    }

    public void appeal(AppealInput in) {
        var me = access.account();
        if (!me.status().equals("SUSPENDED")) throw ApiException.conflict("NOT_SUSPENDED", "This account is not suspended.");
        try {
            db.sql("insert into appeal (id, user_id, message, created_at) values (?, ?, ?, ?)").params(UUID.randomUUID(), me.id(), in.message().strip(), time.now()).update();
        } catch (DuplicateKeyException e) {
            throw ApiException.conflict("ALREADY_WAITING", "Your appeal is already waiting to be read.");
        }
    }

    @Transactional(readOnly = true)
    public Page<AppealItem> appealQueue(int page) {
        access.staff("APPEALS_DECIDE");
        return Page.of(db.sql("select a.id, a.user_id, u.display_name, a.message, u.suspended_reason, a.created_at from appeal a join app_user u on u.id = a.user_id where a.status = 'OPEN' order by a.created_at, a.id limit ? offset ?")
                .params(Page.SIZE + 1, Page.offset(page)).query(AppealItem.class).list(), page);
    }

    public void decideAppeal(UUID id, Decision d) {
        var me = access.staffRecently("APPEALS_DECIDE");
        UUID user = db.sql("select user_id from appeal where id = ? and status = 'OPEN' for update").param(id).query(UUID.class).optional().orElseThrow(() -> ApiException.notFound("That appeal"));
        db.sql("update appeal set status = ?, decision = ?, decided_by = ?, decided_at = ? where id = ?").params(d.approve() ? "REINSTATED" : "UPHELD", d.note().strip(), me.id(), time.now(), id).update();
        audit.record(me.id(), "APPEAL_DECIDED", "USER", user, d.note().strip(), "outcome=" + (d.approve() ? "REINSTATED" : "UPHELD"));
        if (d.approve()) staff.reinstate(me.id(), user, "Appeal accepted");
    }

    // ------------------------------------------------------------------ new terms

    @Transactional(readOnly = true)
    public Page<TermItem> termQueue(int page) {
        access.staff("TERMS_REVIEW");
        return Page.of(db.sql("""
                select kind, id, name, field_name, similar_name as similar from (
                  select 'FIELD' as kind, t.id, t.name, null as field_name, t.created_at,
                         (select a.name from research_field a where a.status = 'APPROVED' and similarity(a.name, t.name) > 0.3 order by similarity(a.name, t.name) desc limit 1) as similar_name
                  from research_field t where t.status = 'PENDING'
                  union all select 'SUBTOPIC', t.id, t.name, f.name, t.created_at,
                         (select a.name from subtopic a where a.status = 'APPROVED' and similarity(a.name, t.name) > 0.3 order by similarity(a.name, t.name) desc limit 1)
                  from subtopic t join research_field f on f.id = t.field_id where t.status = 'PENDING'
                  union all select 'SKILL', t.id, t.name, null, t.created_at,
                         (select a.name from skill a where a.status = 'APPROVED' and similarity(a.name, t.name) > 0.3 order by similarity(a.name, t.name) desc limit 1)
                  from skill t where t.status = 'PENDING') q
                order by created_at, id limit ? offset ?""").params(Page.SIZE + 1, Page.offset(page)).query(TermItem.class).list(), page);
    }

    public void decideTerm(TermKind kind, UUID id, boolean approve) {
        var me = access.staff("TERMS_REVIEW");
        String table = switch (kind) { case FIELD -> "research_field"; case SUBTOPIC -> "subtopic"; case SKILL -> "skill"; };
        // A declined term stays on its author's profile; it only never reaches the shared list.
        int n = db.sql("update " + table + " set status = ? where id = ? and status = 'PENDING'").params(approve ? "APPROVED" : "REJECTED", id).update();
        if (n == 0) throw ApiException.notFound("That term");
        audit.record(me.id(), approve ? "TERM_APPROVED" : "TERM_DECLINED", kind.name(), id, "", "");
    }
}
