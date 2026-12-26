package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CollaborationTest extends ApiTest {
    private Result ask(Person from, Person to, String project) {
        var m = new HashMap<String, Object>(Map.of("toId", to.id, "message", "I can help with this."));
        if (project != null) m.put("projectId", project);
        return from.post("/api/v1/requests", m);
    }
    private String openRequest(Person p) {
        for (var r : p.get("/api/v1/requests").ok().body()) if (r.path("status").asString().equals("PENDING")) return r.path("id").asString();
        throw new AssertionError("No open request");
    }
    private String accept(Person p) { return p.post("/api/v1/requests/" + openRequest(p) + "/accept", null).ok().text("id"); }
    private Map<String, Object> project(String title, String visibility) {
        return new HashMap<>(Map.of("title", title, "problem", "", "description", "", "objective", "", "visibility", visibility, "skillIds", List.of()));
    }
    private String create(Person p, String visibility) { return p.post("/api/v1/projects", project("Copper strip " + UUID.randomUUID(), visibility)).ok().text("id"); }
    private Map<String, Object> update(String stage, String kind, String link) { return Map.of("stage", stage, "kind", kind, "body", "What we did", "link", link); }

    @Test
    void aRequestOpensAWorkspaceOnlyWhenTheOtherPersonAgrees() {
        var a = member("Asha");
        var b = member("Ben");
        var outsider = member("Outsider");
        ask(a, b, null).ok();
        assertThat(ask(a, b, null).code()).isEqualTo("ALREADY_SENT");
        assertThat(a.get("/api/v1/workspaces").ok().body().size()).isZero();
        // Neither the sender nor a stranger can say yes for someone else.
        var id = openRequest(b);
        assertThat(a.post("/api/v1/requests/" + id + "/accept", null).status()).isEqualTo(404);
        assertThat(outsider.post("/api/v1/requests/" + id + "/accept", null).status()).isEqualTo(404);
        var space = accept(b);
        assertThat(b.post("/api/v1/requests/" + id + "/accept", null).code()).isEqualTo("DECIDED");
        assertThat(ask(b, a, null).code()).isEqualTo("CONNECTED");

        var path = "/api/v1/workspaces/" + space;
        a.post(path + "/messages", Map.of("body", "Hello Ben")).ok();
        assertThat(b.get("/api/v1/workspaces").ok().body().get(0).path("unread").asInt()).isOne();
        assertThat(b.get(path).ok().body().path("messages").get(0).path("body").asString()).isEqualTo("Hello Ben");
        assertThat(b.get("/api/v1/workspaces").ok().body().get(0).path("unread").asInt()).isZero();
        // The workspace is private, from other members and from staff alike.
        for (var p : List.of(outsider, staff("PLATFORM_ADMIN"))) {
            assertThat(p.get(path).status()).isEqualTo(404);
            assertThat(p.post(path + "/messages", Map.of("body", "Let me in")).status()).isEqualTo(404);
        }
        assertThat(visitor(path).status()).isEqualTo(401);

        b.put("/api/v1/me/blocks/" + a.id, null).ok();
        assertThat(a.post(path + "/messages", Map.of("body", "Still there?")).code()).isEqualTo("UNAVAILABLE");
    }

    @Test
    void decliningOrBlockingLeavesNoWayIn() {
        var a = member("Asker");
        var b = member("Busy");
        ask(a, b, null).ok();
        b.post("/api/v1/requests/" + openRequest(b) + "/decline", null).ok();
        assertThat(b.get("/api/v1/workspaces").ok().body().size()).isZero();
        b.put("/api/v1/me/blocks/" + a.id, null).ok();
        assertThat(ask(a, b, null).status()).isEqualTo(404);
        assertThat(ask(a, a, null).code()).isEqualTo("SELF");
    }

    @Test
    void aTeamProjectIsInvisibleUntilYouJoinIt() {
        var owner = member("Owner");
        var other = member("Other");
        var id = create(owner, "TEAM");
        var path = "/api/v1/projects/" + id;
        assertThat(other.get(path).status()).isEqualTo(404);
        assertThat(ask(other, owner, id).status()).isEqualTo(404);
        assertThat(visitor(path).status()).isEqualTo(401);
        ask(owner, other, id).ok();
        accept(other);
        var seen = other.get(path).ok().body();
        assertThat(seen.path("onTeam").asBoolean()).isTrue();
        assertThat(seen.path("team").size()).isEqualTo(2);
        assertThat(seen.path("workspaceId").asString()).isNotBlank();
        assertThat(other.put(path, project("Mine now", "MEMBERS")).code()).isEqualTo("OWNER_ONLY");
        assertThat(other.delete(path).code()).isEqualTo("OWNER_ONLY");

        var space = "/api/v1/workspaces/" + seen.path("workspaceId").asString();
        assertThat(owner.post(space + "/leave", null).code()).isEqualTo("OWNER");
        other.post(space + "/leave", null).ok();
        assertThat(other.get(path).status()).isEqualTo(404);
        assertThat(other.get(space).status()).isEqualTo(404);
    }

    @Test
    void aProvenStageNeedsTheRightEvidence() {
        var owner = member("Prover");
        var joiner = member("Joiner");
        var id = create(owner, "MEMBERS");
        var path = "/api/v1/projects/" + id + "/updates";
        assertThat(joiner.post(path, update("IDEA", "NOTE", "")).code()).isEqualTo("NOT_ALLOWED");
        ask(joiner, owner, id).ok();
        accept(owner);
        joiner.post(path, update("IDEA", "NOTE", "")).ok();
        assertThat(joiner.post(path, update("THEORY", "THEORY", "")).code()).isEqualTo("OWNER_ONLY");
        owner.post(path, update("SIMULATION", "SIMULATION", "")).ok();
        assertThat(owner.post(path, update("EXPERIMENT_RESULTS", "EXPERIMENT", "")).code()).isEqualTo("EVIDENCE");
        assertThat(owner.post(path, update("EXPERIMENT_RESULTS", "SIMULATION", "https://example.org/d")).code()).isEqualTo("EVIDENCE");
        assertThat(owner.post(path, update("EXPERIMENT_RESULTS", "EXPERIMENT", "javascript:alert(1)")).status()).isGreaterThanOrEqualTo(400);
        owner.post(path, update("EXPERIMENT_RESULTS", "EXPERIMENT", "https://example.org/d")).ok();
        assertThat(owner.post(path, update("REPLICATED", "EXPERIMENT", "https://example.org/d")).code()).isEqualTo("EVIDENCE");
        assertThat(owner.get("/api/v1/projects/" + id).ok().text("stage")).isEqualTo("EXPERIMENT_RESULTS");
    }

    @Test
    void matchingLooksForWhatEachOneIsMissingAndSaysWhy() {
        var theorist = member("Theorist");
        var maker = member("Maker");
        var hidden = member("Hidden");
        var mine = profile("Theorist");
        mine.put("neededSkillIds", List.of(skill("Circuit design")));
        mine.put("skillIds", List.of(skill("Statistics")));
        theorist.put("/api/v1/me/profile", mine).ok();
        var theirs = profile("Maker");
        theirs.put("skillIds", List.of(skill("Circuit design")));
        theirs.put("neededSkillIds", List.of(skill("Statistics")));
        maker.put("/api/v1/me/profile", theirs).ok();
        theirs.put("displayName", "Hidden");
        theirs.put("sections", Map.of("SKILLS", "PRIVATE"));
        hidden.put("/api/v1/me/profile", theirs).ok();
        var found = theorist.get("/api/v1/me/matches").ok().body();
        var first = found.get(0);
        assertThat(first.path("member").path("displayName").asString()).isEqualTo("Maker");
        assertThat(first.path("theyCanHelpWith").get(0).asString()).isEqualTo("Circuit design");
        assertThat(first.path("youCanHelpWith").get(0).asString()).isEqualTo("Statistics");
        assertThat(found.toString()).doesNotContain("\"Hidden\"");
    }

    @Test
    void anOwnerWhoLeavesPassesTheProjectToTheTeam() {
        var owner = member("Leaver");
        var heir = member("Heir");
        var shared = create(owner, "TEAM");
        var alone = create(owner, "TEAM");
        ask(owner, heir, shared).ok();
        accept(heir);
        assertThat(owner.get("/api/v1/me/export").ok().body().path("projects").size()).isEqualTo(2);
        owner.delete("/api/v1/me").ok();
        assertThat(heir.get("/api/v1/projects/" + shared).ok().body().path("mine").asBoolean()).isTrue();
        assertThat(db.sql("select count(*) from project where id = ?::uuid").param(alone).query(Long.class).single()).isZero();
    }
}
