package com.resonance;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

class SecurityTest extends ApiTest {
    private static final Set<String> PUBLIC = Set.of("/api/v1/status", "/api/v1/reference", "/api/v1/members", "/api/v1/members/photos", "/api/v1/members/{id}",
            "/api/v1/organisations", "/api/v1/organisations/{slug}", "/api/v1/organisations/{slug}/network", "/api/v1/communities", "/api/v1/opportunities");
    private static final Set<String> STAFF_WITHOUT_MFA = Set.of("/api/v1/staff/mfa", "/api/v1/staff/mfa/enrol", "/api/v1/staff/mfa/verify", "/api/v1/staff/invitations/accept");

    @Autowired @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mappings;

    interface Visit { void route(HttpMethod method, String pattern, String path); }

    /** Walks every route the application has, so a route added later is covered without anyone remembering. */
    private void everyRoute(Visit visit) {
        int[] seen = {0};
        mappings.getHandlerMethods().forEach((info, handler) -> {
            for (String pattern : info.getPatternValues()) {
                if (!pattern.startsWith("/api/")) continue;
                String path = pattern.replace("{kind}", "SKILL").replace("{slug}", "nobody").replace("{roleCode}", "MODERATOR").replaceAll("\\{[^}]+}", UUID.randomUUID().toString());
                info.getMethodsCondition().getMethods().forEach(m -> { seen[0]++; visit.route(m.asHttpMethod(), pattern, path); });
            }
        });
        assertThat(seen[0]).isGreaterThan(50);
    }

    // Satisfies every request type's validation, so a refusal is about permission and not a missing field.
    private static final Map<String, Object> ANY_BODY = Map.of("reason", "x", "note", "x", "approve", true, "email", "a@example.org", "roleCode", "MODERATOR", "code", "123456", "token", "x");

    @Test
    void everyRouteNeedsATokenUnlessListedAsPublic() {
        everyRoute((m, pattern, path) -> {
            if (m == HttpMethod.GET && PUBLIC.contains(pattern)) return;
            assertThat(call(null, m, path, m == HttpMethod.GET ? null : ANY_BODY).status()).as(m + " " + pattern).isEqualTo(401);
        });
    }

    @Test
    void anOrdinaryMemberIsRefusedOnEveryStaffRoute() {
        var p = member("Asha");
        everyRoute((m, pattern, path) -> {
            if (!pattern.startsWith("/api/v1/staff") || pattern.endsWith("invitations/accept")) return;
            var r = p.call(m, path, m == HttpMethod.GET ? null : ANY_BODY);
            assertThat(r.status()).as(m + " " + pattern + " " + r.body()).isEqualTo(403);
            assertThat(r.code()).as(pattern).isEqualTo("NOT_ALLOWED");
        });
    }

    @Test
    void evenTheOwnerIsRefusedOnEveryStaffRouteWithoutAnAuthenticatorCode() {
        var owner = staff("PLATFORM_OWNER");
        String token = owner.staffToken;
        owner.staffToken = null;
        everyRoute((m, pattern, path) -> {
            if (!pattern.startsWith("/api/v1/staff") || STAFF_WITHOUT_MFA.contains(pattern)) return;
            assertThat(owner.call(m, path, m == HttpMethod.GET ? null : ANY_BODY).code()).as(m + " " + pattern).isEqualTo("MFA_REQUIRED");
        });
        // Another person's admin session is worth nothing.
        var moderator = staff("MODERATOR");
        moderator.staffToken = token;
        assertThat(moderator.get("/api/v1/staff/reports").code()).isEqualTo("MFA_REQUIRED");
        owner.staffToken = token;
        assertThat(owner.get("/api/v1/staff/people").status()).isEqualTo(200);
    }

    @Test
    void aBadTokenIsRefusedEvenOnPublicPages() {
        assertThat(call(null, HttpMethod.GET, "/api/v1/reference", null, "Authorization", "Bearer nonsense").code()).isEqualTo("BAD_TOKEN");
        assertThat(call(null, HttpMethod.GET, "/api/v1/reference", null, "Authorization", "Basic abc").code()).isEqualTo("BAD_TOKEN");
    }

    @Test
    void anUnconfirmedEmailCanSeeItsOwnAccountAndNothingElse() {
        var p = registered("Unconfirmed");
        p.verified = false;
        assertThat(p.get("/api/v1/me").status()).isEqualTo(200);
        assertThat(p.put("/api/v1/me/profile", profile("X")).code()).isEqualTo("VERIFY_EMAIL");
        assertThat(p.post("/api/v1/organisations", Map.of("name", "Lab", "typeCode", "LABORATORY", "country", "IN", "website", "", "summary", "")).code()).isEqualTo("VERIFY_EMAIL");
    }

    @Test
    void onlyOurOwnSiteMayCallTheApiFromABrowser() throws Exception {
        var ask = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/v1/me").header("Access-Control-Request-Method", "GET");
        mvc.perform(ask.header("Origin", "https://evil.example")).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isForbidden());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/v1/me").header("Access-Control-Request-Method", "GET").header("Origin", "http://localhost:3000"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("Access-Control-Allow-Origin", "http://localhost:3000"));
    }

    @Test
    void tooManyWritesFromOneAddressAreSlowedDown() throws Exception {
        int last = 0;
        for (int i = 0; i < 130 && last != 429; i++) { // 130 covers a minute boundary falling in the middle.
            last = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/reports").with(r -> { r.setRemoteAddr("203.0.113.9"); return r; })).andReturn().getResponse().getStatus();
        }
        assertThat(last).isEqualTo(429);
    }

    @Test
    void oneBusyMemberIsSlowedDownWithoutBlockingOthersOnTheSameNetwork() throws Exception {
        var busy = registered("Busy");
        var calm = registered("Calm");
        int last = 0;
        for (int i = 0; i < 130 && last != 429; i++) last = fromCampus(busy);
        assertThat(last).isEqualTo(429);
        assertThat(fromCampus(calm)).isNotEqualTo(429);
    }

    private int fromCampus(Person who) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/reports").header("Authorization", "Bearer " + who.token())
                .with(r -> { r.setRemoteAddr("203.0.113.50"); return r; })).andReturn().getResponse().getStatus();
    }

    @Test
    void theApiDescriptionIsWrittenForTheWebClient() throws Exception {
        var spec = visitor("/v3/api-docs").ok().body();
        ((tools.jackson.databind.node.ObjectNode) spec).remove("servers");
        Files.writeString(Path.of(System.getProperty("openapi.output")), json.writerWithDefaultPrettyPrinter().writeValueAsString(spec) + "\n");
        assertThat(spec.path("paths").has("/api/v1/me")).isTrue();
    }
}
