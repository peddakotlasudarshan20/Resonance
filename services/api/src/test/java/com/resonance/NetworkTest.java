package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** Communities, opportunities, notices, the feed, search, and the tools inside a workspace. */
class NetworkTest extends ApiTest {
    private String post(Person p, String title) {
        var community = db.sql("select id from community where slug = 'physics'").query(UUID.class).single();
        return p.post("/api/v1/posts", Map.of("communityId", community, "kind", "QUESTION", "title", title, "body", "Why?", "link", "")).ok().text("id");
    }
    private List<String> notices(Person p) {
        var kinds = new ArrayList<String>();
        p.get("/api/v1/notices").ok().body().path("items").forEach(n -> kinds.add(n.path("kind").asString()));
        return kinds;
    }
    private String organisation(Person owner, boolean verified) {
        var slug = owner.post("/api/v1/organisations", Map.of("name", "Org " + UUID.randomUUID(), "typeCode", "STARTUP", "country", "IN", "website", "", "summary", "")).ok().text("slug");
        if (verified) db.sql("update organisation set verified_at = now(), verified_basis = 'x' where slug = ?").param(slug).update();
        return slug;
    }
    private Map<String, Object> opportunity(String title, List<UUID> skills) {
        return Map.of("kind", "INTERNSHIP", "title", title, "body", "Six weeks", "location", "Remote", "link", "", "skillIds", skills, "fieldId", field("physics"));
    }
    private Map<String, Object> project(String title, String visibility, String field, boolean industry) {
        return Map.of("title", title, "problem", "", "description", "", "objective", "", "visibility", visibility, "skillIds", List.of(), "fieldId", field(field), "industryOpen", industry);
    }

    @Test
    void aPostIsAnsweredVotedForAndRemovedOnlyByThoseWhoMay() {
        var asker = member("Asker");
        var helper = member("Helper");
        assertThat(visitor("/api/v1/communities").ok().body().size()).isGreaterThan(15);
        assertThat(visitor("/api/v1/posts").status()).isEqualTo(401);
        var path = "/api/v1/posts/" + post(asker, "Why does sand gather there? " + UUID.randomUUID());
        helper.post(path + "/comments", Map.of("body", "Because the plate is still there.")).ok();
        assertThat(notices(asker)).containsExactly("COMMENT");
        asker.post("/api/v1/notices/read", null).ok();
        assertThat(asker.get("/api/v1/notices").body().path("unread").asInt()).isZero();

        assertThat(asker.put(path + "/vote", null).code()).isEqualTo("OWN");
        helper.put(path + "/vote", null).ok();
        helper.put(path + "/vote", null).ok();
        var seen = asker.get(path).ok().body();
        assertThat(seen.path("post").path("votes").asInt()).isOne();
        var comment = "/api/v1/comments/" + seen.path("comments").get(0).path("id").asString();
        asker.put(comment + "/vote", null).ok();
        assertThat(helper.put(comment + "/vote", null).code()).isEqualTo("OWN");
        assertThat(asker.delete(comment).status()).isEqualTo(404);

        assertThat(helper.delete(path).status()).isEqualTo(404);
        var remove = path.replace("/v1/", "/v1/staff/") + "/remove";
        assertThat(helper.post(remove, Map.of("reason", "x")).code()).isEqualTo("NOT_ALLOWED");
        staff("MODERATOR").post(remove, Map.of("reason", "Spam")).ok();
        assertThat(asker.get(path).status()).isEqualTo(404);
        assertThat(notices(asker)).contains("POST_REMOVED");
    }

    @Test
    void blockedPeopleDoNotMeetInDiscussions() {
        var a = member("Quiet");
        var b = member("Loud");
        var path = "/api/v1/posts/" + post(b, "A loud question " + UUID.randomUUID());
        a.put("/api/v1/me/blocks/" + b.id, null).ok();
        assertThat(a.get(path).status()).isEqualTo(404);
        assertThat(a.post(path + "/comments", Map.of("body", "Hi")).status()).isEqualTo(404);
        a.get("/api/v1/posts").ok().body().path("items").forEach(p -> assertThat(p.path("authorId").asString()).isNotEqualTo(b.id.toString()));
    }

    @Test
    void onlyACheckedOrganisationPublishesAndOnlyItReadsTheAnswers() {
        var owner = member("Boss");
        var follower = member("Follower");
        var able = member("Able");
        var profile = profile("Able");
        profile.put("skillIds", List.of(skill("Soldering")));
        able.put("/api/v1/me/profile", profile).ok();
        assertThat(owner.post("/api/v1/organisations/" + organisation(owner, false) + "/opportunities", opportunity("Too early", List.of())).code()).isEqualTo("NOT_VERIFIED");
        var slug = organisation(owner, true);
        var path = "/api/v1/organisations/" + slug;
        assertThat(follower.post(path + "/opportunities", opportunity("Not mine", List.of())).status()).isEqualTo(404);
        follower.put(path + "/follow", null).ok();
        assertThat(visitor(path + "/network").ok().body().path("followers").asInt()).isOne();
        var id = owner.post(path + "/opportunities", opportunity("Build a sensor", List.of(skill("Soldering")))).ok().text("id");
        assertThat(notices(follower)).containsExactly("OPPORTUNITY");
        assertThat(notices(able)).containsExactly("OPPORTUNITY");

        var listed = visitor("/api/v1/opportunities?org=" + slug).ok().body().path("items").get(0);
        assertThat(listed.path("skills").get(0).asString()).isEqualTo("Soldering");
        assertThat(listed.has("interestedCount")).isFalse();
        var interest = "/api/v1/opportunities/" + id + "/interest";
        able.post(interest, Map.of("message", "I solder well.")).ok();
        assertThat(able.get(interest).status()).isEqualTo(404);
        assertThat(owner.get(interest).ok().body().get(0).path("message").asString()).isEqualTo("I solder well.");
        assertThat(owner.get("/api/v1/opportunities?org=" + slug).body().path("items").get(0).path("interestedCount").asInt()).isOne();
        assertThat(notices(owner)).contains("INTEREST");
        owner.delete("/api/v1/opportunities/" + id).ok();
        assertThat(visitor("/api/v1/opportunities?org=" + slug).body().path("items").size()).isZero();
    }

    @Test
    void aCompanyHearsOfAMilestoneOnlyWhenTheTeamAgreedAndTheEvidenceIsThere() {
        var scientist = member("Scientist");
        var company = member("Company");
        company.put("/api/v1/organisations/" + organisation(company, true) + "/fields", Map.of("fieldIds", List.of(field("physics")))).ok();
        for (boolean open : new boolean[] {false, true}) {
            var updates = "/api/v1/projects/" + scientist.post("/api/v1/projects", project("Milestone " + UUID.randomUUID(), "MEMBERS", "physics", open)).ok().text("id") + "/updates";
            scientist.post(updates, Map.of("stage", "SIMULATION", "kind", "SIMULATION", "body", "Ran it", "link", "")).ok();
            assertThat(notices(company)).doesNotContain("MILESTONE");
            scientist.post(updates, Map.of("stage", "EXPERIMENT_RESULTS", "kind", "EXPERIMENT", "body", "Measured", "link", "https://example.org/d")).ok();
            assertThat(notices(company).contains("MILESTONE")).isEqualTo(open);
        }
    }

    @Test
    void relatedWorkIsPointedOutToBothSides() {
        var a = member("First");
        var b = member("Second");
        String title = "Copper strip soil moisture sensor " + UUID.randomUUID().toString().substring(0, 6);
        a.post("/api/v1/projects", project(title, "MEMBERS", "agriculture", false)).ok();
        var second = b.post("/api/v1/projects", project(title, "MEMBERS", "agriculture", false)).ok().text("id");
        assertThat(notices(a)).contains("RELATED");
        assertThat(notices(b)).contains("RELATED");
        assertThat(b.get("/api/v1/projects/" + second + "/related").ok().body().get(0).path("title").asString()).isEqualTo(title);
    }

    @Test
    void theFeedAndTheSearchFindWhatIsOpenAndNothingElse() {
        var writer = member("Writer");
        var reader = member("Reader");
        String word = "Zirconia" + UUID.randomUUID().toString().substring(0, 8);
        post(writer, word + " question");
        writer.post("/api/v1/me/publications", Map.of("title", word + " paper", "authors", "W", "venue", "J", "year", 2026, "url", "", "kind", "REPORT", "summary", "Short")).ok();
        writer.post("/api/v1/projects", project(word + " project", "TEAM", "physics", true)).ok();
        var found = reader.get("/api/v1/search?q=" + word).ok().body();
        assertThat(found.path("posts").size()).isOne();
        assertThat(found.path("papers").get(0).path("kind").asString()).isEqualTo("REPORT");
        assertThat(found.path("projects").size()).as("a team project stays hidden").isZero();
        assertThat(reader.get("/api/v1/search?q=a").code()).isEqualTo("TOO_SHORT");
        var titles = new ArrayList<String>();
        reader.get("/api/v1/feed").ok().body().forEach(x -> titles.add(x.path("title").asString()));
        assertThat(titles).contains(word + " question", word + " paper").doesNotContain(word + " project");

        var hidden = profile("Writer");
        hidden.put("sections", Map.of("BACKGROUND", "PRIVATE"));
        writer.put("/api/v1/me/profile", hidden).ok();
        assertThat(reader.get("/api/v1/papers?q=" + word).ok().body().path("items").size()).isZero();
    }

    @Test
    void tasksNotesAndFilesStayInsideTheWorkspace() throws Exception {
        var a = member("Ana");
        var b = member("Bo");
        var outsider = member("Outsider");
        a.post("/api/v1/requests", Map.of("toId", b.id, "message", "Shall we?")).ok();
        var space = "/api/v1/workspaces/" + b.post("/api/v1/requests/" + b.get("/api/v1/requests").ok().body().get(0).path("id").asString() + "/accept", null).ok().text("id");
        assertThat(notices(a)).contains("ACCEPTED");
        a.post(space + "/tasks", Map.of("title", "Order copper", "assigneeId", b.id, "dueOn", "2027-01-05", "done", false)).ok();
        assertThat(notices(b)).contains("REQUEST", "TASK");
        assertThat(a.post(space + "/tasks", Map.of("title", "x", "assigneeId", outsider.id, "done", false)).code()).isEqualTo("BAD_CHOICE");
        a.post(space + "/notes", Map.of("title", "Plan", "body", "One", "version", 0)).ok();
        var tools = b.get(space + "/tools").ok().body();
        b.put(space + "/tasks/" + tools.path("tasks").get(0).path("id").asString(), Map.of("title", "Order copper", "done", true)).ok();
        assertThat(a.get(space + "/tools").body().path("tasks").get(0).path("done").asBoolean()).isTrue();
        var note = space + "/notes/" + tools.path("notes").get(0).path("id").asString();
        b.put(note, Map.of("title", "Plan", "body", "Two", "version", 1)).ok();
        assertThat(a.put(note, Map.of("title", "Plan", "body", "Lost", "version", 1)).code()).isEqualTo("CHANGED");

        assertThat(upload(a, space, "run.exe", "x".getBytes())).isEqualTo(422);
        assertThat(upload(a, space, "data.csv", new byte[4_000_001])).isEqualTo(422);
        assertThat(upload(outsider, space, "data.csv", "a,b".getBytes())).isEqualTo(404);
        assertThat(upload(a, space, "data.csv", "a,b".getBytes())).isEqualTo(204);
        var file = space + "/files/" + b.get(space + "/tools").body().path("files").get(0).path("id").asString();
        var got = mvc.perform(MockMvcRequestBuilders.get(file).header("Authorization", "Bearer " + b.token())).andReturn().getResponse();
        assertThat(got.getContentAsString()).isEqualTo("a,b");
        assertThat(got.getHeader("Content-Disposition")).startsWith("attachment").contains("data.csv");
        assertThat(b.delete(file).status()).as("only whoever shared it takes it back").isEqualTo(404);
        assertThat(outsider.get(space + "/tools").status()).isEqualTo(404);
        assertThat(staff("PLATFORM_ADMIN").get(space + "/tools").status()).isEqualTo(404);
        a.delete(file).ok();
    }

    private int upload(Person who, String space, String name, byte[] content) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.post(space + "/files").queryParam("name", name).contentType("application/octet-stream").content(content).header("Authorization", "Bearer " + who.token()))
                .andReturn().getResponse().getStatus();
    }
}
