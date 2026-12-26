package com.resonance.staff;

import static com.resonance.staff.StaffDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.AuditLog;
import com.resonance.common.Time;
import com.resonance.common.Tokens;
import com.resonance.security.Access;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The second step for staff. Kept in our own service because Firebase's authenticator support needs the paid
 * Identity Platform upgrade, and because the check must happen in Java whatever the browser does.
 */
@Service
@Transactional(noRollbackFor = ApiException.class) // A wrong code must still be counted.
public class MfaService {
    private static final int SESSION_HOURS = 8;
    private static final int MAX_FAILURES = 5;

    record Row(String secretCipher, OffsetDateTime confirmedAt, long lastStep, int failedAttempts, OffsetDateTime lockedUntil) {}

    private final Access access;
    private final JdbcClient db;
    private final SecretBox box;
    private final Time time;
    private final AuditLog audit;

    public MfaService(Access access, JdbcClient db, SecretBox box, Time time, AuditLog audit) {
        this.access = access;
        this.db = db;
        this.box = box;
        this.time = time;
        this.audit = audit;
    }

    public MfaState state() {
        var me = access.staffBeforeMfa();
        var row = row(me.id());
        var session = access.caller().staffSession();
        return new MfaState(row != null && row.confirmedAt != null, session == null ? null : session.verifiedAt());
    }

    /** Possible only until a code has been confirmed. After that, a stolen password cannot replace the authenticator. */
    public Enrolment enrol() {
        var me = access.staffBeforeMfa();
        var row = row(me.id());
        if (row != null && row.confirmedAt != null) throw ApiException.conflict("ALREADY_ENROLLED", "An authenticator is already set up.");
        byte[] secret = Totp.newSecret();
        db.sql("insert into staff_mfa (user_id, secret_cipher) values (?, ?) on conflict (user_id) do update set secret_cipher = excluded.secret_cipher where staff_mfa.confirmed_at is null")
                .params(me.id(), box.seal(secret, me.id())).update();
        String key = Totp.base32(secret);
        String label = java.net.URLEncoder.encode("Resonance:" + me.email(), java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
        return new Enrolment(key, "otpauth://totp/" + label + "?secret=" + key + "&issuer=Resonance");
    }

    public Session verify(String input) {
        var me = access.staffBeforeMfa();
        var row = row(me.id());
        if (row == null) throw ApiException.conflict("NOT_ENROLLED", "Set up your authenticator app first.");
        var now = time.now();
        if (row.lockedUntil != null && row.lockedUntil.isAfter(now)) throw ApiException.forbidden("LOCKED", "Too many wrong codes. Wait 15 minutes.");
        String code = input.replaceAll("\\s", "");
        boolean ok;
        if (code.length() == 6) {
            long step = Totp.match(box.open(row.secretCipher, me.id()), code, now.toEpochSecond(), row.lastStep);
            ok = step > 0;
            if (ok) db.sql("update staff_mfa set last_step = ? where user_id = ?").params(step, me.id()).update();
        } else {
            ok = row.confirmedAt != null && db.sql("delete from staff_recovery_code where user_id = ? and code_hash = ?").params(me.id(), Tokens.sha256(code)).update() == 1;
            if (ok) audit.record(me.id(), "STAFF_RECOVERY_CODE_USED", "USER", me.id(), "", "");
        }
        if (!ok) {
            boolean lock = row.failedAttempts + 1 >= MAX_FAILURES;
            db.sql("update staff_mfa set failed_attempts = ?, locked_until = ? where user_id = ?")
                    .params(java.util.Arrays.asList(lock ? 0 : row.failedAttempts + 1, lock ? now.plusMinutes(15) : null, me.id())).update();
            if (lock) audit.record(me.id(), "STAFF_MFA_LOCKED", "USER", me.id(), "Too many wrong codes", "");
            throw ApiException.forbidden("WRONG_CODE", "That code is not right, or it was already used. Wait for the next one.");
        }
        List<String> recovery = new ArrayList<>();
        if (row.confirmedAt == null) {
            for (int i = 0; i < 8; i++) {
                String c = Tokens.random().substring(0, 16);
                recovery.add(c);
                db.sql("insert into staff_recovery_code values (?, ?)").params(me.id(), Tokens.sha256(c)).update();
            }
            audit.record(me.id(), "STAFF_MFA_ENROLLED", "USER", me.id(), "", "");
        }
        db.sql("update staff_mfa set confirmed_at = coalesce(confirmed_at, ?), failed_attempts = 0, locked_until = null where user_id = ?").params(now, me.id()).update();
        db.sql("delete from staff_session where user_id = ? and expires_at <= ?").params(me.id(), now).update();
        String token = Tokens.random();
        db.sql("insert into staff_session values (?, ?, ?, ?)").params(Tokens.sha256(token), me.id(), now, now.plusHours(SESSION_HOURS)).update();
        return new Session(token, now.plusHours(SESSION_HOURS), recovery);
    }

    /** Locks the row, so parallel guesses are counted one after another. */
    private Row row(UUID id) {
        return db.sql("select secret_cipher, confirmed_at, last_step, failed_attempts, locked_until from staff_mfa where user_id = ? for update").param(id).query(Row.class).optional().orElse(null);
    }
}
