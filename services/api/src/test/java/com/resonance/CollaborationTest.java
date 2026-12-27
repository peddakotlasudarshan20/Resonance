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

    /** What this person's list of connections says about someone else, or nothing. */
    private String link(Person p, Person other) {
        for (var c : p.get("/api/v1/connections").ok().body()) if (c.path("personId").asString().equals(other.id.toString())) return c.path("state").asString();
        return "";
    }

    @Test
    void bothSidesAlwaysKnowHowThingsStandBetweenThem() {
        var a = member("Anu");
        var b = member("Bala");
        assertThat(link(a, b)).isEmpty();
        ask(a, b, null).ok();
        assertThat(link(a, b)).isEqualTo("SENT");
        assertThat(link(b, a)).isEqualTo("RECEIVED");
        // Asking back would leave a second request open after the first is answered.
        assertThat(ask(b, a, null).code()).isEqualTo("ASKED_YOU");
        var space = accept(b);
        assertThat(link(a, b)).isEqualTo("CONNECTED");
        assertThat(a.get("/api/v1/connections").ok().body().get(0).path("workspaceId").asString()).isEqualTo(space);
        b.post("/api/v1/workspaces/" + space + "/leave", null).ok();
        assertThat(link(a, b)).isEmpty();
        ask(a, b, null).ok();
    }

    @Test
    void oneAnswerSettlesAQuestionThatWasAskedBothWays() {
        var a = member("First");
        var b = member("Second");
        ask(a, b, null).ok();
        // Two such rows could be made before asking back was refused.
        db.sql("insert into collaboration_request (id, from_id, to_id, message, created_at) values (?, ?, ?, 'Me too', now())").params(UUID.randomUUID(), b.id, a.id).update();
        accept(b);
        for (var p : List.of(a, b)) for (var r : p.get("/api/v1/requests").ok().body()) assertThat(r.path("status").asString()).isEqualTo("ACCEPTED");
        assertThat(a.get("/api/v1/workspaces").ok().body().size()).isOne();
    }

    @Test
    void aNoHoldsForAWhile() {
        var a = member("Eager");
        var b = member("Unsure");
        ask(a, b, null).ok();
        b.post("/api/v1/requests/" + openRequest(b) + "/decline", null).ok();
        assertThat(ask(a, b, null).code()).isEqualTo("SAID_NO");
        ask(b, a, null).ok(); // The one who said no may still change their mind.
    }

    @Test
    void someoneYouAlreadyWorkWithIsNotSuggestedAgain() {
        var a = member("Seeker");
        var b = member("Helper");
        var needs = profile("Seeker");
        needs.put("neededSkillIds", List.of(skill("PCB design")));
        a.put("/api/v1/me/profile", needs).ok();
        var offers = profile("Helper");
        offers.put("skillIds", List.of(skill("PCB design")));
        b.put("/api/v1/me/profile", offers).ok();
        assertThat(a.get("/api/v1/me/matches").ok().body().toString()).contains(b.id.toString());
        ask(a, b, null).ok();
        accept(b);
        assertThat(a.get("/api/v1/me/matches").ok().body().toString()).doesNotContain(b.id.toString());
    }

    @Test
    void aSoftwareProjectFollowsTheDevelopmentLifeCycle() {
        var owner = member("Coder");
        var p = project("Bus timetable app", "MEMBERS");
        p.put("fieldId", field("computer-science"));
        var path = "/api/v1/projects/" + owner.post("/api/v1/projects", p).ok().text("id");
        var seen = owner.get(path).ok().body();
        assertThat(seen.path("track").path("code").asString()).isEqualTo("SOFTWARE");
        assertThat(seen.path("stage").asString()).isEqualTo("SW_PLANNING");
        var names = new java.util.ArrayList<String>();
        for (var s : seen.path("track").path("stages")) names.add(s.path("name").asString());
        assertThat(names).containsExactly("Planning", "Requirements analysis", "System design", "Development", "Testing", "Deployment", "Maintenance");

        assertThat(owner.post(path + "/updates", update("SIMULATION", "NOTE", "")).code()).isEqualTo("BAD_CHOICE");
        assertThat(owner.post(path + "/updates", update("SW_DESIGN", "EXPERIMENT", "")).code()).isEqualTo("BAD_CHOICE");
        assertThat(owner.post(path + "/updates", update("NO_SUCH_STAGE", "NOTE", "")).code()).isEqualTo("BAD_CHOICE");
        owner.post(path + "/updates", update("SW_TESTING", "TEST", "")).ok();
        assertThat(owner.post(path + "/updates", update("SW_DEPLOYMENT", "RELEASE", "")).code()).isEqualTo("EVIDENCE");
        owner.post(path + "/updates", update("SW_DEPLOYMENT", "RELEASE", "https://example.org/app")).ok();
        // Without a stage, an update is about wherever the project is.
        owner.post(path + "/updates", Map.of("kind", "NOTE", "body", "All quiet", "link", "")).ok();
        assertThat(owner.get(path).ok().text("stage")).isEqualTo("SW_DEPLOYMENT");
        var card = owner.get("/api/v1/projects?mine=true").ok().body().path("items").get(0);
        assertThat(card.path("stageName").asString()).isEqualTo("Deployment");
        assertThat(card.path("step").asInt()).isEqualTo(6);
        assertThat(card.path("steps").asInt()).isEqualTo(7);
    }

    @Test
    void theOwnerChoosesTheTrackAndChangingItStartsAgain() {
        var owner = member("Chooser");
        var p = project("A paper about compilers", "MEMBERS");
        p.put("fieldId", field("computer-science"));
        p.put("track", "RESEARCH");
        var path = "/api/v1/projects/" + owner.post("/api/v1/projects", p).ok().text("id");
        assertThat(owner.get(path).ok().text("stage")).isEqualTo("IDEA");
        owner.post(path + "/updates", update("THEORY", "THEORY", "")).ok();
        p.remove("track");
        owner.put(path, p).ok();
        assertThat(owner.get(path).ok().text("stage")).isEqualTo("THEORY");
        p.put("track", "SOFTWARE");
        owner.put(path, p).ok();
        var seen = owner.get(path).ok().body();
        assertThat(seen.path("stage").asString()).isEqualTo("SW_PLANNING");
        assertThat(seen.path("updates").get(0).path("stageName").asString()).isEqualTo("Theoretical development");
        p.put("track", "NOPE");
        assertThat(owner.put(path, p).code()).isEqualTo("BAD_CHOICE");
    }

    @Test
    void everyFieldLeadsToATrackWithStages() {
        var ref = visitor("/api/v1/reference").ok().body();
        var tracks = new HashMap<String, Integer>();
        for (var t : ref.path("tracks")) tracks.put(t.path("code").asString(), t.path("stages").size());
        assertThat(tracks).hasSize(8).allSatisfy((code, stages) -> assertThat(stages).isGreaterThan(4));
        for (var f : ref.path("fields")) assertThat(tracks).containsKey(f.path("trackCode").asString());
    }

    @Test
    void anOpenChatAsksOnlyForWhatIsNew() {
        var a = member("Talker");
        var b = member("Listener");
        ask(a, b, null).ok();
        var path = "/api/v1/workspaces/" + accept(b);
        a.post(path + "/messages", Map.of("body", "One")).ok();
        var first = b.get(path).ok().body().path("messages").get(0).path("id").asString();
        clock.forward(java.time.Duration.ofMinutes(1));
        a.post(path + "/messages", Map.of("body", "Two")).ok();
        clock.forward(java.time.Duration.ofMinutes(1));
        a.post(path + "/messages", Map.of("body", "Three")).ok();
        var second = a.get(path).ok().body().path("messages").get(1).path("id").asString();
        assertThat(b.get(path + "?after=" + second).ok().body().path("messages").size()).isEqualTo(2);
        assertThat(b.get(path + "?after=" + first).ok().body().path("messages").size()).isEqualTo(3);
        // A message from somewhere else says nothing; the whole conversation comes back.
        assertThat(b.get(path + "?after=" + UUID.randomUUID()).ok().body().path("messages").size()).isEqualTo(3);
    }
}
