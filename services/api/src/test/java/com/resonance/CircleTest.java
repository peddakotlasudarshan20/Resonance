package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** Three people who can only help each other all together. */
class CircleTest extends ApiTest {
    private final List<Person> made = new ArrayList<>();

    private Person person(String name, String gives, String needs) {
        var p = member(name);
        skills(p, name, List.of(gives), List.of(needs));
        made.add(p);
        return p;
    }
    private void skills(Person p, String name, List<String> gives, List<String> needs) {
        var profile = profile(name);
        profile.put("skillIds", gives.stream().map(this::skill).toList());
        profile.put("neededSkillIds", needs.stream().map(this::skill).toList());
        p.put("/api/v1/me/profile", profile).ok();
    }
    /** The database is shared between tests, so nobody from one may turn up in another. */
    @AfterEach
    void forget() { made.forEach(p -> db.sql("delete from user_skill where user_id = ?").param(p.id).update()); }

    private JsonNode suggested(Person p) { return p.get("/api/v1/circles").ok().body().path("suggested"); }
    private JsonNode open(Person p) { return p.get("/api/v1/circles").ok().body().path("open"); }
    private List<String> notices(Person p) {
        var kinds = new ArrayList<String>();
        p.get("/api/v1/notices").ok().body().path("items").forEach(n -> kinds.add(n.path("kind").asString()));
        return kinds;
    }

    @Test
    void threePeopleCloseACircleAndAWorkspaceOpensWithTheirPromises() {
        var asha = person("Asha", "Histology", "Ansys");
        var ravi = person("Ravi", "Arduino", "Histology");
        var lakshmi = person("Lakshmi", "Ansys", "Arduino");
        // Nobody here can swap with anybody directly.
        assertThat(asha.get("/api/v1/me/matches").ok().body().size()).isEqualTo(2);
        var seats = suggested(asha).get(0).path("seats");
        assertThat(List.of(seats.get(0).path("name").asString(), seats.get(1).path("name").asString(), seats.get(2).path("name").asString())).containsExactly("Asha", "Ravi", "Lakshmi");
        assertThat(List.of(seats.get(0).path("skill").asString(), seats.get(1).path("skill").asString(), seats.get(2).path("skill").asString())).containsExactly("Histology", "Arduino", "Ansys");
        assertThat(suggested(lakshmi).get(0).path("seats").get(1).path("name").asString()).isEqualTo("Asha");

        // The wrong way round is not a circle.
        assertThat(asha.post("/api/v1/circles", Map.of("secondId", lakshmi.id, "thirdId", ravi.id)).code()).isEqualTo("CHANGED");
        assertThat(asha.post("/api/v1/circles", Map.of("secondId", ravi.id, "thirdId", ravi.id)).code()).isEqualTo("BAD_CHOICE");
        var id = asha.post("/api/v1/circles", Map.of("secondId", ravi.id, "thirdId", lakshmi.id)).ok().text("id");
        assertThat(notices(ravi)).contains("CIRCLE");
        assertThat(suggested(ravi).size()).isZero();
        assertThat(open(ravi).get(0).path("seats").get(0).path("name").asString()).isEqualTo("Ravi");
        assertThat(open(ravi).get(0).path("seats").get(0).path("joined").asBoolean()).isFalse();

        var join = "/api/v1/circles/" + id + "/join";
        assertThat(member("Outsider").post(join, null).status()).isEqualTo(404);
        // Starting the same circle from another seat is a yes to the one that exists.
        assertThat(ravi.post("/api/v1/circles", Map.of("secondId", lakshmi.id, "thirdId", asha.id)).ok().text("id")).isEqualTo(id);
        assertThat(ravi.post(join, null).ok().body().has("workspaceId")).isFalse();
        var space = lakshmi.post(join, null).ok().text("workspaceId");
        assertThat(notices(asha)).contains("CIRCLE_JOINED", "CIRCLE_CLOSED");
        assertThat(asha.post(join, null).code()).isEqualTo("DECIDED");
        assertThat(asha.get("/api/v1/workspaces/" + space).ok().body().path("members").size()).isEqualTo(3);
        var tasks = new ArrayList<String>();
        asha.get("/api/v1/workspaces/" + space + "/tools").ok().body().path("tasks").forEach(t -> tasks.add(t.path("assigneeName").asString() + ": " + t.path("title").asString()));
        assertThat(tasks).containsExactlyInAnyOrder("Asha: Help Ravi with Histology", "Ravi: Help Lakshmi with Arduino", "Lakshmi: Help Asha with Ansys");
        assertThat(open(asha).get(0).path("status").asString()).isEqualTo("CLOSED");
        assertThat(suggested(asha).size()).isZero();
    }

    @Test
    void aNoEndsItWithoutSayingWhose() {
        var a = person("A", "Histology", "Ansys");
        var b = person("B", "Arduino", "Histology");
        var c = person("C", "Ansys", "Arduino");
        var id = a.post("/api/v1/circles", Map.of("secondId", b.id, "thirdId", c.id)).ok().text("id");
        c.post("/api/v1/circles/" + id + "/leave", null).ok();
        var ended = a.get("/api/v1/notices").ok().body().path("items").get(0);
        assertThat(ended.path("kind").asString()).isEqualTo("CIRCLE_ENDED");
        assertThat(ended.has("actorName")).isFalse();
        assertThat(notices(b)).doesNotContain("CIRCLE_ENDED");
        assertThat(open(a).size()).isZero();
        assertThat(suggested(a).size()).isZero();
        assertThat(b.post("/api/v1/circles/" + id + "/join", null).code()).isEqualTo("DECIDED");
    }

    @Test
    void nobodyIsOfferedWhoCouldSwapDirectlyOrChoseNotToBeFound() {
        var a = person("A", "Histology", "Ansys");
        var b = person("B", "Arduino", "Histology");
        var c = person("C", "Ansys", "Arduino");
        assertThat(suggested(a).size()).isOne();

        b.put("/api/v1/me/blocks/" + c.id, null).ok();
        assertThat(suggested(a).size()).isZero();
        b.delete("/api/v1/me/blocks/" + c.id).ok();

        // Now B and C can help each other without anyone else.
        skills(c, "C", List.of("Ansys", "Soldering"), List.of("Arduino"));
        skills(b, "B", List.of("Arduino"), List.of("Histology", "Soldering"));
        assertThat(suggested(a).size()).isZero();

        skills(b, "B", List.of("Arduino"), List.of("Histology"));
        assertThat(suggested(a).size()).isOne();
        var hidden = profile("C");
        hidden.put("skillIds", List.of(skill("Ansys")));
        hidden.put("neededSkillIds", List.of(skill("Arduino")));
        hidden.put("discoverable", false);
        c.put("/api/v1/me/profile", hidden).ok();
        assertThat(suggested(a).size()).isZero();
        assertThat(a.post("/api/v1/circles", Map.of("secondId", b.id, "thirdId", c.id)).code()).isEqualTo("CHANGED");
    }
}
