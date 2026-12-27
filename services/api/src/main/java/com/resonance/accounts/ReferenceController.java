package com.resonance.accounts;

import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.common.Tracks;
import com.resonance.security.Access;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** The lists behind every picker: categories, identities, organisation types, fields, subtopics and skills. */
@RestController
@RequestMapping("/api/v1")
public class ReferenceController {
    public record Category(@NotNull String code, @NotNull String name, @NotNull String description) {}
    public record IdentityType(@NotNull String code, @NotNull String name, @NotNull String categoryCode) {}
    public record OrganisationType(@NotNull String code, @NotNull String name, @NotNull String categoryCode) {}
    public record Field(@NotNull UUID id, @NotNull String slug, @NotNull String name, int modeN, int modeM, @NotNull String trackCode) {}
    public record Subtopic(@NotNull UUID id, @NotNull UUID fieldId, @NotNull String name) {}
    public record Skill(@NotNull UUID id, @NotNull String name, String groupName) {}
    public record Reference(@NotNull List<Category> categories, @NotNull List<IdentityType> identities, @NotNull List<OrganisationType> organisationTypes,
                            @NotNull List<Field> fields, @NotNull List<Subtopic> subtopics, @NotNull List<Skill> skills, @NotNull List<Tracks.Track> tracks) {}
    public enum TermKind { FIELD, SUBTOPIC, SKILL }
    public record TermInput(@NotNull TermKind kind, UUID fieldId, @NotBlank(message = "Enter a name.") @Size(max = 60) String name) {}
    public record Term(@NotNull UUID id, @NotNull String name, boolean pending) {}
    public record Status(@NotNull String service, @NotNull String environment) {}

    private static final int TERMS_PER_DAY = 20;

    private final JdbcClient db;
    private final Access access;
    private final Time time;
    private final com.resonance.common.ResonanceProperties properties;
    private final Tracks tracks;

    public ReferenceController(JdbcClient db, Access access, Time time, com.resonance.common.ResonanceProperties properties, Tracks tracks) {
        this.db = db;
        this.access = access;
        this.time = time;
        this.properties = properties;
        this.tracks = tracks;
    }

    @GetMapping("/status")
    public Status status() { return new Status("resonance-api", properties.environment()); }

    @GetMapping("/reference")
    @Transactional(readOnly = true)
    public Reference reference() {
        var viewer = access.memberOrNull();
        UUID me = viewer == null ? new UUID(0, 0) : viewer.id();
        String mine = "(status = 'APPROVED' or created_by = ?)";
        return new Reference(
                db.sql("select code, name, description from account_category where self_selectable order by sort_order").query(Category.class).list(),
                db.sql("select t.code, t.name, t.category_code from identity_type t join account_category c on c.code = t.category_code where c.self_selectable order by t.sort_order").query(IdentityType.class).list(),
                db.sql("select code, name, category_code from organisation_type order by sort_order").query(OrganisationType.class).list(),
                db.sql("select id, slug, name, mode_n, mode_m, track_code from research_field where " + mine + " order by name = 'Other', name").param(me).query(Field.class).list(),
                db.sql("select id, field_id, name from subtopic where " + mine + " order by name").param(me).query(Subtopic.class).list(),
                db.sql("select id, name, group_name from skill where " + mine + " order by name").param(me).query(Skill.class).list(),
                tracks.all());
    }

    /** Adding something that already exists returns the existing one, so the list does not fill with duplicates. */
    @PostMapping("/terms")
    @Transactional
    public Term add(@Valid @RequestBody TermInput in) {
        var me = access.member();
        String name = in.name().strip().replaceAll("\\s+", " ");
        String table = switch (in.kind()) { case FIELD -> "research_field"; case SUBTOPIC -> "subtopic"; case SKILL -> "skill"; };
        boolean sub = in.kind() == TermKind.SUBTOPIC;
        if (sub && (in.fieldId() == null || db.sql("select 1 from research_field where id = ? and (status = 'APPROVED' or created_by = ?)")
                .params(in.fieldId(), me.id()).query().listOfRows().isEmpty())) {
            throw ApiException.invalid("CHOOSE_FIELD", "Choose the field this subtopic belongs to.");
        }
        record Existing(UUID id, String name, String status, UUID createdBy) {}
        var q = db.sql("select id, name, status, created_by from " + table + " where lower(name) = lower(:name)" + (sub ? " and field_id = :field" : "")).param("name", name);
        if (sub) q = q.param("field", in.fieldId());
        var existing = q.query(Existing.class).optional().orElse(null);
        if (existing != null) {
            if (existing.status.equals("APPROVED") || me.id().equals(existing.createdBy)) {
                return new Term(existing.id, existing.name, existing.status.equals("PENDING"));
            }
            throw ApiException.conflict("TERM_WAITING", existing.status.equals("PENDING")
                    ? "Someone already suggested this. It will be available once it has been checked."
                    : "This was suggested before and not added. Try a more common name.");
        }
        long today = db.sql("""
                select (select count(*) from research_field where created_by = :me and created_at > :since)
                     + (select count(*) from subtopic where created_by = :me and created_at > :since)
                     + (select count(*) from skill where created_by = :me and created_at > :since)""")
                .param("me", me.id()).param("since", time.now().minusDays(1)).query(Long.class).single();
        if (today >= TERMS_PER_DAY) throw ApiException.forbidden("DAILY_LIMIT", "You can add " + TERMS_PER_DAY + " new terms a day.");
        UUID id = switch (in.kind()) {
            case FIELD -> {
                int[] mode = freeMode();
                String slug = name.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
                yield db.sql("insert into research_field (slug, name, mode_n, mode_m, status, created_by, created_at) values (?, ?, ?, ?, 'PENDING', ?, ?) returning id")
                        .params((slug.isEmpty() ? "field" : slug) + "-" + UUID.randomUUID().toString().substring(0, 6), name, mode[0], mode[1], me.id(), time.now()).query(UUID.class).single();
            }
            case SUBTOPIC -> db.sql("insert into subtopic (field_id, name, status, created_by, created_at) values (?, ?, 'PENDING', ?, ?) returning id")
                    .params(in.fieldId(), name, me.id(), time.now()).query(UUID.class).single();
            case SKILL -> db.sql("insert into skill (name, status, created_by, created_at) values (?, 'PENDING', ?, ?) returning id")
                    .params(name, me.id(), time.now()).query(UUID.class).single();
        };
        return new Term(id, name, true);
    }

    /** The simplest plate mode no other field uses, so a new field gets its own figure. */
    private int[] freeMode() {
        record Mode(int modeN, int modeM) {}
        var used = new java.util.HashSet<>(db.sql("select mode_n, mode_m from research_field").query(Mode.class).list());
        for (int m = 2; m < 10; m++) for (int n = 1; n < m; n++) if (!used.contains(new Mode(n, m))) return new int[] {n, m};
        return new int[] {1, 2};
    }
}
