package com.resonance;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.resonance.security.IdentityProvider;
import com.resonance.security.VerifiedIdentity;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Real HTTP routing, real security chain, real PostgreSQL. Only Supabase Auth and the clock are replaced. */
@SpringBootTest(properties = "springdoc.api-docs.enabled=true")
@AutoConfigureMockMvc
@Import(ApiTest.Fakes.class)
public abstract class ApiTest {
    @Autowired protected MockMvc mvc;
    @Autowired protected JdbcClient db;
    @Autowired protected ObjectMapper json;
    @Autowired protected FakeIdentities identities;
    @Autowired protected TestClock clock;

    public static class TestClock extends Clock {
        volatile Duration offset = Duration.ZERO;
        public void forward(Duration d) { offset = offset.plus(d); }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId z) { return this; }
        @Override public Instant instant() { return Instant.now().plus(offset); }
    }

    /** Tokens look like "uid|email|verified|authTime". */
    public static class FakeIdentities implements IdentityProvider {
        public final List<String> deleted = new CopyOnWriteArrayList<>();
        public final List<String> revoked = new CopyOnWriteArrayList<>();
        public volatile boolean failing;
        public volatile VerifiedIdentity byEmail;
        @Override public VerifiedIdentity verify(String t) {
            String[] p = t.split("\\|");
            return p.length != 4 ? null : new VerifiedIdentity(p[0], p[1], Boolean.parseBoolean(p[2]), Instant.ofEpochSecond(Long.parseLong(p[3])));
        }
        @Override public void revokeSessions(String uid) { revoked.add(uid); }
        @Override public void delete(String uid) {
            if (failing) throw new IllegalStateException("Supabase is down");
            deleted.add(uid);
        }
        @Override public VerifiedIdentity findByEmail(String email) { return byEmail; }
    }

    @TestConfiguration
    static class Fakes {
        @Bean @ServiceConnection PostgreSQLContainer postgres() {
            return new PostgreSQLContainer(DockerImageName.parse("pgvector/pgvector:pg17").asCompatibleSubstituteFor("postgres"));
        }
        @Bean @Primary FakeIdentities fakeIdentities() { return new FakeIdentities(); }
        @Bean @Primary TestClock testClock() { return new TestClock(); }
    }

    public record Result(int status, JsonNode body) {
        public String code() { return body.path("code").asString(""); }
        public Result ok() {
            if (status >= 300) throw new AssertionError("Expected success, got " + status + ": " + body);
            return this;
        }
        public String text(String field) { return body.path(field).asString(""); }
    }

    /** A person with their own account and, for staff, their own admin session. */
    public class Person {
        public final String uid = "u-" + UUID.randomUUID();
        public String email = uid + "@example.org";
        public boolean verified = true;
        public Instant signedInAt = clock.instant();
        public String staffToken;
        public String staffSecret;
        public UUID id;

        public Result call(HttpMethod method, String path, Object body, String... headers) { return ApiTest.this.call(this, method, path, body, headers); }
        public Result get(String path) { return call(HttpMethod.GET, path, null); }
        public Result post(String path, Object body) { return call(HttpMethod.POST, path, body); }
        public Result put(String path, Object body) { return call(HttpMethod.PUT, path, body); }
        public Result delete(String path) { return call(HttpMethod.DELETE, path, null); }
        String token() { return uid + "|" + email + "|" + verified + "|" + signedInAt.getEpochSecond(); }
        public void signIn() { signedInAt = clock.instant(); }
    }

    private static int address = 0;

    protected Result call(Person who, HttpMethod method, String path, Object body, String... headers) {
        try {
            var r = request(method, path);
            // Each call comes from its own address, so the rate limiter is tested only where it is meant to be.
            int n = address++;
            r.with(q -> { q.setRemoteAddr("10." + (n >> 16 & 255) + "." + (n >> 8 & 255) + "." + (n & 255)); return q; });
            if (who != null) r.header("Authorization", "Bearer " + who.token());
            if (who != null && who.staffToken != null) r.header("X-Staff-Session", who.staffToken);
            for (int i = 0; i < headers.length; i += 2) r.header(headers[i], headers[i + 1]);
            if (body != null) r.contentType(MediaType.APPLICATION_JSON).content(body instanceof String s ? s : json.writeValueAsString(body));
            var res = mvc.perform(r).andReturn().getResponse();
            String text = res.getContentAsString();
            return new Result(res.getStatus(), text.isBlank() ? json.createObjectNode() : json.readTree(text));
        } catch (Exception e) {
            throw new AssertionError(e);
        }
    }

    protected Result visitor(String path) { return call(null, HttpMethod.GET, path, null); }

    protected Person registered(String name) {
        var p = new Person();
        p.post("/api/v1/accounts/register", "{\"displayName\":\"" + name + "\",\"dateOfBirth\":\"1998-04-02\",\"acceptTerms\":true}").ok();
        p.id = db.sql("select id from app_user where auth_uid = ?").param(p.uid).query(UUID.class).single();
        return p;
    }

    protected Person member(String name) {
        var p = registered(name);
        p.put("/api/v1/me/profile", profile(name)).ok();
        return p;
    }

    protected java.util.Map<String, Object> profile(String name) {
        var m = new java.util.HashMap<String, Object>();
        for (String s : List.of("headline", "bio", "curiosity", "helpNeeded", "learningGoals", "education", "affiliation", "experience", "university")) m.put(s, "");
        m.put("displayName", name);
        m.put("openToMentoring", false);
        m.put("discoverable", true);
        m.put("visibility", "MEMBERS");
        for (String s : List.of("identities", "languages", "fieldIds", "subtopicIds", "skillIds", "neededSkillIds")) m.put(s, List.of());
        m.put("sections", java.util.Map.of());
        return m;
    }

    /** Gives a role directly in the database, the way only the server can, then passes MFA through the API. */
    protected Person staff(String role) {
        var p = member(role);
        db.sql("insert into user_platform_role (user_id, role_code, granted_at) values (?, ?, now())").params(p.id, role).update();
        com.resonance.staff.StaffCodes.enrol(p, clock);
        return p;
    }

    protected UUID skill(String name) { return db.sql("select id from skill where name = ?").param(name).query(UUID.class).single(); }
    protected UUID field(String slug) { return db.sql("select id from research_field where slug = ?").param(slug).query(UUID.class).single(); }
}
