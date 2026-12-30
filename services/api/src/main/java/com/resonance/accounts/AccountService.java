package com.resonance.accounts;

import static com.resonance.accounts.ProfileDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.Countries;
import com.resonance.common.Time;
import com.resonance.outbox.Outbox;
import com.resonance.security.Access;
import com.resonance.security.Caller;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    static final int MINIMUM_AGE = 18;

    private final Access access;
    private final AppUsers users;
    private final Profiles profiles;
    private final ProfileReader reader;
    private final JdbcClient db;
    private final Outbox outbox;
    private final Time time;

    public AccountService(Access access, AppUsers users, Profiles profiles, ProfileReader reader, JdbcClient db, Outbox outbox, Time time) {
        this.access = access;
        this.users = users;
        this.profiles = profiles;
        this.reader = reader;
        this.db = db;
        this.outbox = outbox;
        this.time = time;
    }

    /** Under 18: nothing is stored here and the sign-in is deleted. The rollback exemption keeps that deletion. */
    @Transactional(noRollbackFor = ApiException.class)
    public UUID register(RegisterInput in) {
        var caller = access.caller();
        if (caller.account() != null) return caller.account().id();
        var today = LocalDate.ofInstant(time.now().toInstant(), ZoneOffset.UTC);
        if (in.dateOfBirth().plusYears(MINIMUM_AGE).isAfter(today)) {
            outbox.send(SignInHandlers.DELETE, caller.identity().uid());
            throw ApiException.forbidden("UNDER_18", "Resonance is open to people aged 18 and over for now. We have not kept your details.");
        }
        if (in.dateOfBirth().isBefore(today.minusYears(120))) throw ApiException.invalid("BAD_DATE", "Check your date of birth.");
        var id = caller.identity();
        // Two tabs finishing sign-up together must not create two accounts.
        db.sql("select pg_advisory_xact_lock(hashtextextended(?, 1))").param(id.uid()).query().listOfRows();
        var existing = users.findByAuthUid(id.uid());
        if (existing.isPresent()) return existing.get().id();
        var user = users.saveAndFlush(new AppUser(id.uid(), id.email(), id.emailVerified(), in.displayName().strip(), in.dateOfBirth(), time.now()));
        profiles.saveAndFlush(new Profile(user.id(), time.now()));
        return user.id();
    }

    @Transactional(readOnly = true)
    public Me me() {
        Caller c = access.caller();
        var a = c.account();
        if (a == null) {
            return new Me(false, c.identity().email(), c.identity().emailVerified(), null, null, false, null, null, List.of(), List.of(), List.of(), List.of());
        }
        var user = users.findById(a.id()).orElseThrow();
        var orgs = db.sql("""
                select o.id, o.slug, o.name, t.name as type_name, t.category_code, m.role, o.verified_at is not null as verified
                from organisation_member m join organisation o on o.id = m.organisation_id join organisation_type t on t.code = o.type_code
                where m.user_id = ? order by o.name""").param(a.id()).query(MyOrganisation.class).list();
        // Only a confirmed address can see what was sent to it.
        List<MyInvitation> invitations = !c.identity().emailVerified() ? List.of() : db.sql("""
                select i.id, o.name as organisation_name, i.role, i.expires_at
                from organisation_invitation i join organisation o on o.id = i.organisation_id
                where i.email = lower(?) and i.status = 'PENDING' and i.expires_at > ? order by i.created_at""")
                .params(c.identity().email(), time.now()).query(MyInvitation.class).list();
        return new Me(true, c.identity().email(), c.identity().emailVerified(), user.status(), user.suspendedReason(), user.onboardedAt() != null,
                reader.view(a.id(), a), reader.settings(a.id()), orgs, invitations,
                a.roles().stream().sorted().toList(), a.permissions().stream().sorted().toList());
    }

    @Transactional
    public void saveProfile(ProfileInput in) {
        var me = access.member();
        if (in.country() != null) Countries.check(in.country());
        var user = users.findById(me.id()).orElseThrow();
        user.rename(in.displayName().strip());
        user.onboarded(time.now());
        profiles.findById(me.id()).orElseThrow().apply(in, time.now());
        users.flush();

        replaceIdentities(me.id(), in.identities());
        db.sql("delete from user_language where user_id = ?").param(me.id()).update();
        for (String l : new LinkedHashSet<>(in.languages())) db.sql("insert into user_language values (?, ?)").params(me.id(), l).update();
        replace(me.id(), "user_field", "field_id", "research_field", in.fieldIds(), "");
        replace(me.id(), "user_subtopic", "subtopic_id", "subtopic", in.subtopicIds(), "");
        db.sql("delete from user_skill where user_id = ?").param(me.id()).update();
        link(me.id(), "user_skill", "skill", in.skillIds(), ", 'OFFERS'");
        link(me.id(), "user_skill", "skill", in.neededSkillIds(), ", 'NEEDS'");
        db.sql("delete from profile_section_visibility where user_id = ?").param(me.id()).update();
        in.sections().forEach((s, v) -> db.sql("insert into profile_section_visibility values (?, ?, ?)").params(me.id(), s.name(), v.name()).update());
    }

    /** The first identity in the list is the main one. Staff roles are not identities and cannot be reached from here. */
    private void replaceIdentities(UUID userId, List<String> codes) {
        db.sql("delete from user_identity where user_id = ?").param(userId).update();
        boolean first = true;
        for (String code : new LinkedHashSet<>(codes)) {
            int n = db.sql("""
                    insert into user_identity (user_id, identity_code, is_primary)
                    select ?, t.code, ? from identity_type t join account_category c on c.code = t.category_code
                    where t.code = ? and c.self_selectable""").params(userId, first, code).update();
            if (n == 0) throw ApiException.invalid("BAD_IDENTITY", "Choose from the listed roles.");
            first = false;
        }
    }

    private void replace(UUID userId, String table, String column, String source, Collection<UUID> ids, String extra) {
        db.sql("delete from " + table + " where user_id = ?").param(userId).update();
        link(userId, table, source, ids, extra);
    }

    /** A term works at once for the person who added it, and for nobody else until it is approved. */
    private void link(UUID userId, String table, String source, Collection<UUID> ids, String extra) {
        var wanted = new LinkedHashSet<>(ids);
        if (wanted.isEmpty()) return;
        int n = db.sql("insert into " + table + " select :me, t.id" + extra + " from " + source
                        + " t where t.id in (:ids) and (t.status = 'APPROVED' or t.created_by = :me)")
                .param("me", userId).param("ids", wanted).update();
        if (n != wanted.size()) throw ApiException.invalid("BAD_CHOICE", "One of your choices is no longer available. Reload and try again.");
    }

    @Transactional
    public void signOutEverywhere() {
        var me = access.account();
        var user = users.findById(me.id()).orElseThrow();
        user.endSessions(time.now());
        db.sql("delete from staff_session where user_id = ?").param(me.id()).update();
        outbox.send(SignInHandlers.REVOKE, user.authUid());
    }

    @Transactional
    public void delete() {
        var me = access.account();
        if (access.caller().identity().signedInAt().isBefore(time.now().minusMinutes(10).toInstant())) {
            throw ApiException.forbidden("SIGN_IN_AGAIN", "Sign in again to delete your account.");
        }
        if (me.roles().contains("PLATFORM_OWNER")) {
            throw ApiException.conflict("PLATFORM_OWNER", "The platform owner cannot be deleted from here.");
        }
        // Locks the organisations so two owners cannot both leave at the same moment.
        db.sql("select id from organisation where id in (select organisation_id from organisation_member where user_id = ? and role = 'OWNER') for update")
                .param(me.id()).query().listOfRows();
        var alone = db.sql("""
                select o.name from organisation o join organisation_member m on m.organisation_id = o.id and m.user_id = ? and m.role = 'OWNER'
                where not exists (select 1 from organisation_member x where x.organisation_id = o.id and x.role = 'OWNER' and x.user_id <> ?)
                order by o.name""").params(me.id(), me.id()).query(String.class).list();
        if (!alone.isEmpty()) {
            throw ApiException.conflict("LAST_OWNER", "You are the only owner of " + String.join(", ", alone) + ". Make someone else an owner, or delete it, first.");
        }
        // A shared project outlives its owner: the longest-standing colleague takes it over. One with nobody else goes too.
        db.sql("""
                update project p set owner_id = (select m.user_id from project_member m where m.project_id = p.id and m.user_id <> p.owner_id order by m.joined_at, m.user_id limit 1)
                where p.owner_id = ? and exists (select 1 from project_member m where m.project_id = p.id and m.user_id <> p.owner_id)""").param(me.id()).update();
        outbox.send(SignInHandlers.DELETE, users.findById(me.id()).orElseThrow().authUid());
        db.sql("delete from app_user where id = ?").param(me.id()).update();
    }

    /** Everything we hold about the member, as plain data. */
    @Transactional(readOnly = true)
    public Map<String, Object> export() {
        var me = access.account();
        var out = new LinkedHashMap<String, Object>();
        out.put("exportedAt", time.now());
        out.put("account", db.sql("select id, email, display_name, date_of_birth, status, suspended_reason, terms_accepted_at, onboarded_at, last_seen_at, created_at from app_user where id = ?")
                .param(me.id()).query().singleRow());
        out.put("profile", reader.view(me.id(), me));
        out.put("settings", reader.settings(me.id()));
        out.put("organisations", rows("select o.name, m.role, m.title, m.joined_at from organisation_member m join organisation o on o.id = m.organisation_id where m.user_id = ?", me.id()));
        out.put("verificationRequests", rows("select kind, evidence_note, evidence_url, status, decision_note, created_at, decided_at from verification_request where user_id = ?", me.id()));
        out.put("reportsYouMade", rows("select reason, details, status, created_at from report where reporter_id = ?", me.id()));
        out.put("appeals", rows("select message, status, decision, created_at, decided_at from appeal where user_id = ?", me.id()));
        out.put("blockedPeople", rows("select blocked_id, created_at from user_block where user_id = ?", me.id()));
        out.put("projects", rows("select p.title, p.problem, p.description, p.objective, p.stage, p.visibility, p.created_at from project_member m join project p on p.id = m.project_id where m.user_id = ?", me.id()));
        out.put("projectUpdates", rows("select project_id, stage, kind, body, link, created_at from project_update where author_id = ?", me.id()));
        out.put("requestsYouSent", rows("select to_id, project_id, message, status, created_at from collaboration_request where from_id = ?", me.id()));
        out.put("skillCircles", rows("select c.status, s.name as skill_you_give, m.joined_at, c.created_at from circle_member m join circle c on c.id = m.circle_id join skill s on s.id = m.skill_id where m.user_id = ?", me.id()));
        out.put("messagesYouSent", rows("select workspace_id, body, created_at from message where author_id = ? order by created_at", me.id()));
        out.put("publications", rows("select title, authors, venue, year, url, kind, summary from user_publication where user_id = ?", me.id()));
        out.put("achievements", rows("select title, description, year from user_achievement where user_id = ?", me.id()));
        out.put("posts", rows("select kind, title, body, link, created_at from post where author_id = ?", me.id()));
        out.put("comments", rows("select post_id, body, created_at from post_comment where author_id = ?", me.id()));
        out.put("opportunitiesYouAnswered", rows("select o.title, i.message, i.created_at from opportunity_interest i join opportunity o on o.id = i.opportunity_id where i.user_id = ?", me.id()));
        out.put("filesYouShared", rows("select name, size, created_at from workspace_file where uploader_id = ?", me.id()));
        out.put("activeDays", rows("select day from daily_activity where user_id = ? order by day", me.id()));
        return out;
    }

    private List<Map<String, Object>> rows(String sql, UUID id) {
        return db.sql(sql).param(id).query().listOfRows();
    }
}
