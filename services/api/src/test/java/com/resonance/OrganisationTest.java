package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class OrganisationTest extends ApiTest {
    private static final Map<String, Object> LAB = Map.of("name", "Deccan Materials Lab", "typeCode", "LABORATORY", "country", "IN", "website", "", "summary", "");

    private String create(Person owner) { return "/api/v1/organisations/" + owner.post("/api/v1/organisations", LAB).ok().text("slug"); }

    private Person join(Person inviter, String org, String role) {
        var p = member("Member " + role);
        String id = inviter.post(org + "/invitations", Map.of("email", p.email.toUpperCase(), "role", role)).ok().body().path("invitation").path("id").asString();
        p.post("/api/v1/invitations/" + id + "/accept", null).ok();
        return p;
    }

    private Result role(Person by, String org, Person of, String role) { return by.put(org + "/members/" + of.id, Map.of("role", role, "title", "")); }

    @Test
    void retryingACreateDoesNotMakeASecondOrganisation() {
        var p = member("Owner");
        String a = p.call(HttpMethod.POST, "/api/v1/organisations", LAB, "Idempotency-Key", "k1").ok().text("id");
        String b = p.call(HttpMethod.POST, "/api/v1/organisations", LAB, "Idempotency-Key", "k1").ok().text("id");
        assertThat(b).isEqualTo(a);
    }

    @Test
    void anInvitationWorksOnlyForTheAddressItWasSentTo() {
        var owner = member("Owner");
        String org = create(owner);
        var invited = member("Invited");
        var stranger = member("Stranger");
        var r = owner.post(org + "/invitations", Map.of("email", invited.email, "role", "MANAGER")).ok().body();
        assertThat(r.path("emailed").asBoolean()).isFalse(); // No SMTP in tests, and the API says so.
        String accept = "/api/v1/invitations/" + r.path("invitation").path("id").asString() + "/accept";
        assertThat(stranger.post(accept, null).status()).isEqualTo(404);
        invited.verified = false;
        assertThat(invited.post(accept, null).code()).isEqualTo("VERIFY_EMAIL");
        assertThat(invited.get("/api/v1/me").body().path("invitations").size()).isZero();
        invited.verified = true;
        assertThat(invited.get("/api/v1/me").body().path("invitations").size()).isOne();
        invited.post(accept, null).ok();
        assertThat(invited.post(accept, null).status()).isEqualTo(404);
        assertThat(invited.get(org).body().path("myRole").asString()).isEqualTo("MANAGER");
    }

    @Test
    void invitationsExpireAndCanBeWithdrawn() {
        var owner = member("Owner");
        String org = create(owner);
        var late = member("Late");
        String id = owner.post(org + "/invitations", Map.of("email", late.email, "role", "MEMBER")).ok().body().path("invitation").path("id").asString();
        clock.forward(Duration.ofDays(15));
        assertThat(late.post("/api/v1/invitations/" + id + "/accept", null).status()).isEqualTo(404);
        String second = owner.post(org + "/invitations", Map.of("email", late.email, "role", "MEMBER")).ok().body().path("invitation").path("id").asString();
        owner.delete(org + "/invitations/" + second).ok();
        assertThat(late.post("/api/v1/invitations/" + second + "/accept", null).status()).isEqualTo(404);
    }

    @Test
    void outsidersSeeNothingOfAnUnverifiedOrganisation() {
        var owner = member("Owner");
        var outsider = member("Outsider");
        String org = create(owner);
        for (String path : new String[] {org, org + "/members", org + "/invitations"}) assertThat(outsider.get(path).status()).as(path).isEqualTo(404);
        assertThat(visitor(org).status()).isEqualTo(404);
        assertThat(outsider.post(org + "/invitations", Map.of("email", outsider.email, "role", "OWNER")).status()).isEqualTo(404);
        assertThat(role(outsider, org, owner, "MEMBER").status()).isEqualTo(404);
        assertThat(outsider.delete(org).status()).isEqualTo(404);
        assertThat(outsider.delete(org + "/members/" + owner.id).status()).isEqualTo(404);
    }

    @Test
    void eachRoleReachesOnlyWhatIsBelowIt() {
        var owner = member("Owner");
        String org = create(owner);
        var admin = join(owner, org, "ADMIN");
        var admin2 = join(owner, org, "ADMIN");
        var manager = join(admin, org, "MANAGER");
        var plain = join(manager, org, "MEMBER");

        // Raising yourself, or anyone to your own level, fails.
        assertThat(role(admin, org, admin, "OWNER").status()).isEqualTo(403);
        assertThat(role(admin, org, plain, "ADMIN").status()).isEqualTo(403);
        assertThat(role(manager, org, manager, "ADMIN").status()).isEqualTo(403);
        assertThat(role(plain, org, plain, "OWNER").status()).isEqualTo(403);
        assertThat(admin.post(org + "/invitations", Map.of("email", "x@example.org", "role", "ADMIN")).status()).isEqualTo(403);
        assertThat(manager.post(org + "/invitations", Map.of("email", "x@example.org", "role", "MANAGER")).status()).isEqualTo(403);
        assertThat(plain.post(org + "/invitations", Map.of("email", "x@example.org", "role", "MEMBER")).status()).isEqualTo(403);
        // Neither does acting on an equal or someone above.
        assertThat(admin.delete(org + "/members/" + admin2.id).status()).isEqualTo(403);
        assertThat(admin.delete(org + "/members/" + owner.id).status()).isEqualTo(403);
        assertThat(manager.delete(org + "/members/" + plain.id).status()).isEqualTo(403);
        assertThat(admin.delete(org).status()).isEqualTo(403);
        assertThat(plain.get(org + "/invitations").status()).isEqualTo(403);
        assertThat(plain.get(org + "/members").status()).isEqualTo(200);
        // What is below works.
        role(admin, org, plain, "MANAGER").ok();
        role(owner, org, admin2, "OWNER").ok();
        assertThat(db.sql("select count(*) from audit_log where action = 'ORG_ROLE_CHANGED' and target_id = ?").param(plain.id.toString()).query(Long.class).single()).isOne();
    }

    @Test
    void removingSomeoneEndsAccessAtOnceAndKeepsTheirAccount() {
        var owner = member("Owner");
        String org = create(owner);
        var p = join(owner, org, "ADMIN");
        owner.delete(org + "/members/" + p.id).ok();
        assertThat(p.get(org).status()).isEqualTo(404);
        assertThat(p.get(org + "/members").status()).isEqualTo(404);
        var me = p.get("/api/v1/me").ok().body();
        assertThat(me.path("registered").asBoolean()).isTrue();
        assertThat(me.path("organisations").size()).isZero();
    }

    @Test
    void anOrganisationNeverLosesItsLastOwner() {
        var owner = member("Owner");
        String org = create(owner);
        assertThat(owner.delete(org + "/members/" + owner.id).code()).isEqualTo("LAST_OWNER");
        assertThat(role(owner, org, owner, "MEMBER").code()).isEqualTo("LAST_OWNER");
        assertThat(owner.delete("/api/v1/me").code()).isEqualTo("LAST_OWNER");
        var second = join(owner, org, "OWNER");
        // Two owners leaving at the same moment: exactly one may go.
        var a = CompletableFuture.supplyAsync(() -> owner.delete(org + "/members/" + owner.id).status());
        var b = CompletableFuture.supplyAsync(() -> second.delete(org + "/members/" + second.id).status());
        assertThat(java.util.List.of(a.join(), b.join())).containsExactlyInAnyOrder(204, 409);
    }

    @Test
    void verificationIsDecidedByAnOfficerAndIsLostWhenTheNameChanges() {
        var owner = member("Owner");
        String org = create(owner);
        var person = join(owner, org, "MEMBER");
        String confirm = org + "/members/" + person.id + "/affiliation";
        assertThat(owner.put(confirm, null).code()).isEqualTo("NOT_VERIFIED");
        assertThat(person.post(org + "/verification", Map.of("note", "Please", "url", "")).status()).isEqualTo(403);
        owner.post(org + "/verification", Map.of("note", "Registered society", "url", "https://example.org")).ok();
        assertThat(owner.post(org + "/verification", Map.of("note", "Again", "url", "")).code()).isEqualTo("ALREADY_WAITING");

        var officer = staff("VERIFICATION_OFFICER");
        String id = null;
        for (var i : officer.get("/api/v1/staff/verification").ok().body().path("items")) if (i.path("email").asString().equals(owner.email)) id = i.path("id").asString();
        officer.post("/api/v1/staff/verification/" + id, Map.of("approve", true, "note", "Registration certificate checked")).ok();
        assertThat(visitor(org).ok().text("verifiedBasis")).isEqualTo("Registration certificate checked");
        assertThat(visitor(org).body().has("myRole")).isFalse();
        assertThat(visitor("/api/v1/organisations?category=RESEARCH_ORG").body().toString()).contains("Deccan");
        assertThat(visitor("/api/v1/organisations?category=COMPANY").body().toString()).doesNotContain("Deccan");
        // Seeing the public page does not open the workspace.
        assertThat(member("Reader").get(org + "/members").status()).isEqualTo(404);

        assertThat(person.put(confirm, null).status()).isEqualTo(403);
        owner.put(confirm, null).ok();
        assertThat(person.get("/api/v1/me").body().path("profile").path("affiliations").size()).isOne();

        owner.put(org, Map.of("name", "Famous University", "country", "IN", "website", "", "summary", "", "about", "")).ok();
        assertThat(visitor(org).status()).isEqualTo(404);
        assertThat(person.get("/api/v1/me").body().path("profile").path("affiliations").size()).isZero();
    }
}
