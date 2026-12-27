package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import com.resonance.outbox.Outbox;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class AccountTest extends ApiTest {
    @Autowired Outbox outbox;

    private long accounts(Person p) { return db.sql("select count(*) from app_user where auth_uid = ?").param(p.uid).query(Long.class).single(); }
    private Map<String, Object> born(LocalDate d) { return Map.of("displayName", "Ravi", "dateOfBirth", d.toString(), "acceptTerms", true); }

    @Test
    void someoneUnder18LeavesNothingBehind() {
        var p = new Person();
        var today = LocalDate.ofInstant(clock.instant(), ZoneOffset.UTC);
        var r = p.post("/api/v1/accounts/register", born(today.minusYears(18).plusDays(1)));
        assertThat(r.code()).isEqualTo("UNDER_18");
        assertThat(accounts(p)).isZero();
        assertThat(identities.deleted).contains(p.uid);
        // The birthday itself counts.
        var q = new Person();
        q.post("/api/v1/accounts/register", born(today.minusYears(18))).ok();
        assertThat(accounts(q)).isOne();
    }

    @Test
    void aFailedSignInDeletionIsRetriedByTheSweep() {
        var p = member("Leaving");
        identities.failing = true;
        try {
            p.delete("/api/v1/me").ok();
            assertThat(identities.deleted).doesNotContain(p.uid);
        } finally {
            identities.failing = false;
        }
        assertThat(accounts(p)).isZero();
        clock.forward(Duration.ofMinutes(10));
        outbox.sweep();
        assertThat(identities.deleted).contains(p.uid);
    }

    @Test
    void registeringTwiceKeepsOneAccountAndTermsAreRequired() {
        var p = registered("Once");
        p.post("/api/v1/accounts/register", born(LocalDate.of(1990, 1, 1))).ok();
        assertThat(accounts(p)).isOne();
        assertThat(new Person().post("/api/v1/accounts/register", Map.of("displayName", "A", "dateOfBirth", "1990-01-01", "acceptTerms", false)).body().path("fields").has("acceptTerms")).isTrue();
    }

    @Test
    void onePersonHoldsSeveralIdentitiesAndCanChangeThem() {
        var p = member("Meera");
        var in = profile("Meera");
        in.put("identities", List.of("PROFESSOR", "MENTOR", "COMPANY_REPRESENTATIVE"));
        var ids = p.put("/api/v1/me/profile", in).ok().body().path("profile").path("identities");
        assertThat(ids.size()).isEqualTo(3);
        assertThat(ids.get(0).path("code").asString()).isEqualTo("PROFESSOR");
        assertThat(ids.get(0).path("primary").asBoolean()).isTrue();
        in.put("identities", List.of("MENTOR"));
        assertThat(p.put("/api/v1/me/profile", in).ok().body().path("profile").path("identities").size()).isOne();
        assertThat(accounts(p)).isOne();
    }

    @Test
    void nobodyCanPickAStaffRoleAsAnIdentity() {
        var p = member("Sneaky");
        for (String code : List.of("PLATFORM_ADMIN", "PLATFORM_OWNER", "MODERATOR", "PLATFORM")) {
            var in = profile("Sneaky");
            in.put("identities", List.of(code));
            in.put("roles", List.of(code));
            in.put("staffRoles", List.of(code));
            assertThat(p.put("/api/v1/me/profile", in).code()).isEqualTo("BAD_IDENTITY");
        }
        assertThat(p.get("/api/v1/me").body().path("staffRoles").size()).isZero();
        // The same holds if a future staff category is added to the identity table by mistake.
        db.sql("insert into identity_type values ('TEST_STAFF', 'PLATFORM', 'Test', 'PLATFORM', 99)").update();
        var in = profile("Sneaky");
        in.put("identities", List.of("TEST_STAFF"));
        assertThat(p.put("/api/v1/me/profile", in).code()).isEqualTo("BAD_IDENTITY");
    }

    @Test
    void hiddenSectionsAreAbsentAndHiddenProfilesLookLikeTheyDoNotExist() {
        var p = member("Private Person");
        var viewer = member("Viewer");
        var in = profile("Private Person");
        in.put("bio", "secret bio");
        in.put("education", "secret education");
        in.put("skillIds", List.of(skill("PCB design")));
        in.put("visibility", "PUBLIC");
        in.put("sections", Map.of("ABOUT", "PUBLIC", "BACKGROUND", "PRIVATE", "SKILLS", "MEMBERS"));
        p.put("/api/v1/me/profile", in).ok();
        String path = "/api/v1/members/" + p.id;

        var seenByVisitor = visitor(path).ok().body();
        assertThat(seenByVisitor.has("about")).isTrue();
        assertThat(seenByVisitor.has("skills")).isFalse();
        var seenByMember = viewer.get(path).ok().body();
        assertThat(seenByMember.has("skills")).isTrue();
        assertThat(seenByMember.has("background")).isFalse();
        assertThat(seenByMember.toString()).doesNotContain("secret education", p.email, "1998");
        // A search on a hidden skill must not reveal it either.
        assertThat(visitor("/api/v1/members?skill=PCB design").body().toString()).doesNotContain(p.id.toString());
        assertThat(visitor("/api/v1/members?q=PCB").body().toString()).doesNotContain(p.id.toString());
        assertThat(viewer.get("/api/v1/members?q=PCB").body().toString()).contains(p.id.toString());

        in.put("visibility", "MEMBERS");
        p.put("/api/v1/me/profile", in).ok();
        assertThat(visitor(path).status()).isEqualTo(404);
        in.put("visibility", "PRIVATE");
        p.put("/api/v1/me/profile", in).ok();
        assertThat(viewer.get(path).status()).isEqualTo(404);
        assertThat(viewer.get("/api/v1/members?q=Private").body().toString()).doesNotContain(p.id.toString());
    }

    @Test
    void blockingHidesBothPeopleFromEachOther() {
        var a = member("Blocker");
        var b = member("Blocked");
        a.put("/api/v1/me/blocks/" + b.id, null).ok();
        assertThat(b.get("/api/v1/members/" + a.id).status()).isEqualTo(404);
        assertThat(a.get("/api/v1/members/" + b.id).status()).isEqualTo(404);
        assertThat(b.get("/api/v1/members?q=Blocker").body().toString()).doesNotContain(a.id.toString());
        a.delete("/api/v1/me/blocks/" + b.id).ok();
        assertThat(b.get("/api/v1/members/" + a.id).status()).isEqualTo(200);
    }

    @Test
    void signingOutEverywhereEndsOldSessionsAndAllowsNewOnes() {
        var p = member("Traveller");
        p.post("/api/v1/me/sign-out-everywhere", null).ok();
        assertThat(p.get("/api/v1/me").code()).isEqualTo("SESSION_ENDED");
        assertThat(identities.revoked).contains(p.uid);
        clock.forward(Duration.ofSeconds(2));
        p.signIn();
        assertThat(p.get("/api/v1/me").status()).isEqualTo(200);
    }

    @Test
    void deletingNeedsARecentSignInAndRemovesEverything() {
        var p = member("Goodbye");
        p.signedInAt = clock.instant().minus(Duration.ofHours(1));
        assertThat(p.delete("/api/v1/me").code()).isEqualTo("SIGN_IN_AGAIN");
        p.signIn();
        p.delete("/api/v1/me").ok();
        assertThat(accounts(p)).isZero();
        assertThat(db.sql("select count(*) from profile where user_id = ?").param(p.id).query(Long.class).single()).isZero();
        assertThat(p.get("/api/v1/me").body().path("registered").asBoolean()).isFalse();
    }

    @Test
    void theExportHoldsTheMembersOwnData() {
        var p = member("Exporter");
        var body = p.get("/api/v1/me/export").ok().body();
        assertThat(body.path("account").path("email").asString()).isEqualTo(p.email);
        assertThat(body.has("activeDays")).isTrue();
    }

    @Test
    void aNewTermWorksForItsAuthorAtOnceAndForOthersAfterReview() {
        var author = member("Author");
        var other = member("Other");
        var term = author.post("/api/v1/terms", Map.of("kind", "SKILL", "name", "Glass  blowing")).ok().body();
        assertThat(term.path("name").asString()).isEqualTo("Glass blowing");
        String id = term.path("id").asString();
        var in = profile("Author");
        in.put("skillIds", List.of(id));
        author.put("/api/v1/me/profile", in).ok();
        var theirs = profile("Other");
        theirs.put("skillIds", List.of(id));
        assertThat(other.put("/api/v1/me/profile", theirs).code()).isEqualTo("BAD_CHOICE");
        assertThat(other.post("/api/v1/terms", Map.of("kind", "SKILL", "name", "glass blowing")).code()).isEqualTo("TERM_WAITING");
        assertThat(visitor("/api/v1/reference").body().toString()).doesNotContain(id);

        var admin = staff("PLATFORM_ADMIN");
        admin.post("/api/v1/staff/terms/SKILL/" + id + "/approve", null).ok();
        other.put("/api/v1/me/profile", theirs).ok();
        // An existing name is reused, not duplicated.
        assertThat(other.post("/api/v1/terms", Map.of("kind", "SKILL", "name", "PCB DESIGN")).ok().text("id")).isEqualTo(skill("PCB design").toString());
    }

    @Test
    void aDeclinedTermDoesNotLockItsAuthorOutOfTheirProfile() {
        var author = member("Declined");
        String id = author.post("/api/v1/terms", Map.of("kind", "FIELD", "name", "Dowsing")).ok().text("id");
        staff("MODERATOR").post("/api/v1/staff/terms/FIELD/" + id + "/decline", null).ok();
        var in = profile("Declined");
        in.put("fieldIds", List.of(id));
        author.put("/api/v1/me/profile", in).ok();
        var modes = db.sql("select mode_n * 100 + mode_m from research_field").query(Integer.class).list();
        assertThat(modes).doesNotHaveDuplicates();
    }

    @Test
    void aPhotoReachesThePeopleListButOnlyWhereTheProfileDoes() {
        var a = member("Pictured");
        var b = member("Viewer");
        var photo = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
        var p = profile("Pictured");
        p.put("photoUrl", photo);
        a.put("/api/v1/me/profile", p).ok();
        java.util.function.Function<com.resonance.ApiTest.Result, String> version = r -> {
            for (var c : r.ok().body().path("items")) if (c.path("id").asString().equals(a.id.toString())) return c.path("photoVersion").asString("");
            return "not listed";
        };
        assertThat(version.apply(b.get("/api/v1/members?q=Pictured"))).hasSize(12);
        assertThat(b.get("/api/v1/members?q=Pictured").body().toString()).doesNotContain("base64");
        var ask = "/api/v1/members/photos?ids=" + a.id + "," + b.id;
        var got = b.get(ask).ok().body();
        assertThat(got.size()).isOne();
        assertThat(got.get(0).path("photoUrl").asString()).isEqualTo(photo);
        assertThat(visitor(ask).ok().body().size()).isZero();
        a.put("/api/v1/me/blocks/" + b.id, null).ok();
        assertThat(b.get(ask).ok().body().size()).isZero();
        assertThat(a.get(ask).ok().body().size()).isOne();
    }

    @Test
    void publicationsFollowTheBackgroundSettingAndLinkOnlyToTheWeb() {
        var a = member("Author");
        var b = member("Reader");
        java.util.function.Function<String, java.util.Map<String, Object>> paper = url -> java.util.Map.of("title", "On soil", "authors", "", "venue", "", "url", url);
        assertThat(a.post("/api/v1/me/publications", paper.apply("javascript:alert(1)")).status()).isGreaterThanOrEqualTo(400);
        a.post("/api/v1/me/publications", paper.apply("https://example.org/soil")).ok();
        assertThat(b.get("/api/v1/members/" + a.id).ok().body().path("publications").size()).isOne();
        var p = profile("Author");
        p.put("sections", java.util.Map.of("BACKGROUND", "PRIVATE"));
        a.put("/api/v1/me/profile", p).ok();
        assertThat(b.get("/api/v1/members/" + a.id).ok().body().path("publications").size()).isZero();
        assertThat(a.get("/api/v1/members/" + a.id).ok().body().path("publications").size()).isOne();
    }
}
