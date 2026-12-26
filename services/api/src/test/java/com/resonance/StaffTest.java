package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.resonance.security.VerifiedIdentity;
import com.resonance.staff.StaffCodes;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;

class StaffTest extends ApiTest {
    private static final Map<String, String> WHY = Map.of("reason", "Test reason");

    private String token(Person by, String email, String role) {
        return by.post("/api/v1/staff/invitations", Map.of("email", email, "roleCode", role)).ok().text("link").split("#")[1];
    }

    @Test
    void staffAreMadeOnlyByInvitationAndOnlyDownwards() {
        var owner = staff("PLATFORM_OWNER");
        var admin = member("New admin");
        String t = token(owner, admin.email, "PLATFORM_ADMIN");
        assertThat(member("Thief").post("/api/v1/staff/invitations/accept", Map.of("token", t)).status()).isEqualTo(404);
        admin.post("/api/v1/staff/invitations/accept", Map.of("token", t)).ok();
        assertThat(admin.post("/api/v1/staff/invitations/accept", Map.of("token", t)).status()).isEqualTo(404);
        // The role alone opens nothing until an authenticator is set up.
        assertThat(admin.get("/api/v1/staff/people").code()).isEqualTo("MFA_REQUIRED");
        StaffCodes.enrol(admin, clock);
        assertThat(admin.get("/api/v1/staff/people").status()).isEqualTo(200);

        for (String role : new String[] {"PLATFORM_ADMIN", "PLATFORM_OWNER"}) {
            assertThat(admin.post("/api/v1/staff/invitations", Map.of("email", "x@example.org", "roleCode", role)).code()).isEqualTo("NOT_ALLOWED");
        }
        assertThat(owner.post("/api/v1/staff/invitations", Map.of("email", "x@example.org", "roleCode", "PLATFORM_OWNER")).code()).isEqualTo("NOT_ALLOWED");
        assertThat(admin.post("/api/v1/staff/people/" + owner.id + "/roles/PLATFORM_OWNER/remove", WHY).status()).isEqualTo(403);
        assertThat(admin.post("/api/v1/staff/accounts/" + owner.id + "/suspend", WHY).status()).isEqualTo(403);
        assertThat(admin.post("/api/v1/staff/people/" + owner.id + "/reset-mfa", WHY).status()).isEqualTo(403);

        owner.post("/api/v1/staff/people/" + admin.id + "/roles/PLATFORM_ADMIN/remove", WHY).ok();
        assertThat(admin.get("/api/v1/staff/people").code()).isEqualTo("NOT_ALLOWED");
    }

    @Test
    void staffInvitationsExpire() {
        var owner = staff("PLATFORM_OWNER");
        var late = member("Late");
        String t = token(owner, late.email, "MODERATOR");
        clock.forward(Duration.ofHours(49));
        assertThat(late.post("/api/v1/staff/invitations/accept", Map.of("token", t)).status()).isEqualTo(404);
    }

    @Test
    void eachStaffRoleSeesOnlyItsOwnQueues() {
        var moderator = staff("MODERATOR");
        var officer = staff("VERIFICATION_OFFICER");
        assertThat(moderator.get("/api/v1/staff/reports").status()).isEqualTo(200);
        assertThat(moderator.get("/api/v1/staff/accounts").status()).isEqualTo(200);
        assertThat(officer.get("/api/v1/staff/verification").status()).isEqualTo(200);
        for (String path : new String[] {"verification", "appeals", "people", "audit", "figures"}) assertThat(moderator.get("/api/v1/staff/" + path).code()).as(path).isEqualTo("NOT_ALLOWED");
        for (String path : new String[] {"reports", "appeals", "accounts", "people", "audit", "figures", "terms"}) assertThat(officer.get("/api/v1/staff/" + path).code()).as(path).isEqualTo("NOT_ALLOWED");
        assertThat(officer.post("/api/v1/staff/accounts/" + moderator.id + "/suspend", WHY).code()).isEqualTo("NOT_ALLOWED");
        assertThat(moderator.get("/api/v1/staff/queues").status()).isEqualTo(200);
    }

    @Test
    void sensitiveActionsNeedAFreshCodeAndSessionsEnd() {
        var admin = staff("PLATFORM_ADMIN");
        var target = member("Target");
        clock.forward(Duration.ofMinutes(11));
        assertThat(admin.get("/api/v1/staff/accounts").status()).isEqualTo(200);
        assertThat(admin.post("/api/v1/staff/accounts/" + target.id + "/suspend", WHY).code()).isEqualTo("MFA_AGAIN");
        admin.staffToken = admin.post("/api/v1/staff/mfa/verify", Map.of("code", StaffCodes.code(admin.staffSecret, clock, 0))).ok().text("token");
        admin.post("/api/v1/staff/accounts/" + target.id + "/suspend", WHY).ok();
        clock.forward(Duration.ofHours(9));
        assertThat(admin.get("/api/v1/staff/accounts").code()).isEqualTo("MFA_REQUIRED");
    }

    @Test
    void wrongCodesLockTheDoorAndAUsedCodeIsSpent() {
        var admin = staff("PLATFORM_ADMIN");
        String used = StaffCodes.code(admin.staffSecret, clock, 0);
        assertThat(admin.post("/api/v1/staff/mfa/verify", Map.of("code", used)).code()).isEqualTo("WRONG_CODE");
        // A stolen password cannot swap the authenticator.
        assertThat(admin.post("/api/v1/staff/mfa/enrol", null).code()).isEqualTo("ALREADY_ENROLLED");
        for (int i = 0; i < 4; i++) admin.post("/api/v1/staff/mfa/verify", Map.of("code", used));
        clock.forward(Duration.ofMinutes(1));
        assertThat(admin.post("/api/v1/staff/mfa/verify", Map.of("code", StaffCodes.code(admin.staffSecret, clock, 0))).code()).isEqualTo("LOCKED");
        clock.forward(Duration.ofMinutes(15));
        admin.post("/api/v1/staff/mfa/verify", Map.of("code", StaffCodes.code(admin.staffSecret, clock, 0))).ok();
    }

    @Test
    void aRecoveryCodeWorksOnce() {
        var p = member("Recovering");
        db.sql("insert into user_platform_role (user_id, role_code, granted_at) values (?, 'MODERATOR', now())").param(p.id).update();
        String secret = p.post("/api/v1/staff/mfa/enrol", null).ok().text("secret");
        var codes = p.post("/api/v1/staff/mfa/verify", Map.of("code", StaffCodes.code(secret, clock, 0))).ok().body().path("recoveryCodes");
        assertThat(codes.size()).isEqualTo(8);
        var one = Map.of("code", codes.get(0).asString());
        p.staffToken = p.post("/api/v1/staff/mfa/verify", one).ok().text("token");
        assertThat(p.get("/api/v1/staff/reports").status()).isEqualTo(200);
        assertThat(p.post("/api/v1/staff/mfa/verify", one).code()).isEqualTo("WRONG_CODE");
    }

    @Test
    void aSuspendedMemberCanOnlyAppealAndReturnsWhenItIsAccepted() {
        var admin = staff("PLATFORM_ADMIN");
        var p = member("Suspended");
        assertThat(p.post("/api/v1/me/appeals", Map.of("message", "x")).code()).isEqualTo("NOT_SUSPENDED");
        admin.post("/api/v1/staff/accounts/" + p.id + "/suspend", WHY).ok();
        // Still signed in, so they can read why and appeal.
        assertThat(identities.revoked).doesNotContain(p.uid);
        assertThat(p.get("/api/v1/me").ok().text("suspendedReason")).isEqualTo("Test reason");
        assertThat(p.put("/api/v1/me/profile", profile("X")).code()).isEqualTo("SUSPENDED");
        assertThat(p.post("/api/v1/reports", Map.of("userId", admin.id, "reason", "SPAM", "details", "x")).code()).isEqualTo("SUSPENDED");
        assertThat(member("Someone").get("/api/v1/members/" + p.id).status()).isEqualTo(404);
        p.post("/api/v1/me/appeals", Map.of("message", "It was a mistake")).ok();
        assertThat(p.post("/api/v1/me/appeals", Map.of("message", "Again")).code()).isEqualTo("ALREADY_WAITING");
        String id = null;
        for (var a : admin.get("/api/v1/staff/appeals").ok().body().path("items")) if (a.path("userId").asString().equals(p.id.toString())) id = a.path("id").asString();
        admin.post("/api/v1/staff/appeals/" + id, Map.of("approve", true, "note", "Agreed")).ok();
        p.put("/api/v1/me/profile", profile("Back")).ok();
    }

    @Test
    void aReportReachesModeratorsWithOnlyWhatTheReporterWrote() {
        var reporter = member("Reporter");
        var subject = member("Subject");
        assertThat(reporter.post("/api/v1/reports", Map.of("userId", reporter.id, "reason", "SPAM", "details", "x")).code()).isEqualTo("SELF");
        reporter.post("/api/v1/reports", Map.of("userId", subject.id, "reason", "SPAM", "details", "Sent me adverts")).ok();
        var moderator = staff("MODERATOR");
        tools.jackson.databind.JsonNode item = null;
        for (var r : moderator.get("/api/v1/staff/reports").ok().body().path("items")) if (r.path("subjectUserId").asString("").equals(subject.id.toString())) item = r;
        assertThat(item.path("details").asString()).isEqualTo("Sent me adverts");
        assertThat(item.toString()).doesNotContain(subject.email);
        String path = "/api/v1/staff/reports/" + item.path("id").asString();
        moderator.post(path, Map.of("approve", false, "note", "Not spam")).ok();
        assertThat(moderator.post(path, Map.of("approve", true, "note", "x")).status()).isEqualTo(404);
    }

    @Test
    void anOfficerCannotApproveThemselves() {
        var officer = staff("VERIFICATION_OFFICER");
        officer.post("/api/v1/me/verification", Map.of("kind", "FACULTY", "note", "Me", "url", "")).ok();
        String id = officer.get("/api/v1/me/verification").ok().body().get(0).path("id").asString();
        assertThat(officer.post("/api/v1/staff/verification/" + id, Map.of("approve", true, "note", "Sure")).code()).isEqualTo("OWN_REQUEST");
        staff("VERIFICATION_OFFICER").post("/api/v1/staff/verification/" + id, Map.of("approve", true, "note", "Faculty page checked")).ok();
        assertThat(officer.get("/api/v1/me").body().path("profile").path("badges").get(0).path("basis").asString()).isEqualTo("Faculty page checked");
    }

    @Test
    void figuresAreRealAndTheRangeIsChecked() {
        var admin = staff("PLATFORM_ADMIN");
        var f = admin.get("/api/v1/staff/figures").ok().body();
        assertThat(f.path("registered").asLong()).isEqualTo(db.sql("select count(*) from app_user").query(Long.class).single());
        assertThat(f.path("registrationsByDay").size()).isEqualTo(30);
        assertThat(f.path("activeToday").asLong()).isPositive();
        assertThat(admin.get("/api/v1/staff/figures?from=2020-01-01&to=2026-01-01").code()).isEqualTo("BAD_RANGE");
    }

    @Test
    void theAuditLogCannotBeChangedAndNoticesIfItIs() {
        var owner = staff("PLATFORM_OWNER");
        token(owner, "someone@example.org", "MODERATOR");
        assertThat(owner.get("/api/v1/staff/audit/check").ok().body().path("intact").asBoolean()).isTrue();
        assertThatThrownBy(() -> db.sql("update audit_log set reason = 'nothing to see'").update()).hasMessageContaining("append-only");
        assertThatThrownBy(() -> db.sql("delete from audit_log").update()).hasMessageContaining("append-only");
        assertThatThrownBy(() -> db.sql("truncate audit_log").update()).hasMessageContaining("append-only");
        // Even someone with full database access who removes the guard leaves a visible break.
        long id = db.sql("select max(id) from audit_log").query(Long.class).single();
        String before = db.sql("select reason from audit_log where id = ?").param(id).query(String.class).single();
        db.sql("alter table audit_log disable trigger audit_log_no_change").update();
        try {
            db.sql("update audit_log set reason = 'edited' where id = ?").param(id).update();
            assertThat(owner.get("/api/v1/staff/audit/check").body().path("firstBrokenEntry").asLong()).isEqualTo(id);
            db.sql("update audit_log set reason = ? where id = ?").params(before, id).update();
        } finally {
            db.sql("alter table audit_log enable trigger audit_log_no_change").update();
        }
        assertThat(owner.get("/api/v1/staff/audit/check").body().path("intact").asBoolean()).isTrue();
    }

    @Test
    void aFounderIsProvisionedOnceAndOnlyWithAConfirmedAddress() {
        var founder = member("Founder");
        var job = com.resonance.staff.FounderJob.job(db, identities, clock, context);
        db.sql("delete from user_platform_role where role_code = 'PLATFORM_OWNER'").update();
        identities.byEmail = null;
        assertThat(com.resonance.staff.FounderJob.run(job, founder.email)).contains("Sign up");
        identities.byEmail = new VerifiedIdentity(founder.uid, founder.email, false, Instant.EPOCH);
        assertThat(com.resonance.staff.FounderJob.run(job, founder.email)).contains("not been confirmed");
        identities.byEmail = new VerifiedIdentity(founder.uid, founder.email, true, Instant.EPOCH);
        assertThat(com.resonance.staff.FounderJob.run(job, founder.email)).isNull();
        assertThat(com.resonance.staff.FounderJob.run(job, founder.email)).contains("already exists");
        assertThat(founder.get("/api/v1/me").body().path("staffRoles").toString()).contains("PLATFORM_OWNER");
    }

    @org.springframework.beans.factory.annotation.Autowired org.springframework.context.ConfigurableApplicationContext context;
}
