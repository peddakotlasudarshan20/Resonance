package com.resonance.security;

import com.resonance.common.ApiException;
import com.resonance.common.Time;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Every service method that needs a permission starts with one of these calls. */
@Component
public class Access {
    static final int SENSITIVE_MINUTES = 10;
    private final Time time;

    public Access(Time time) { this.time = time; }

    /** Null for a visitor who is not signed in. */
    public Caller callerOrNull() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof Caller c ? c : null;
    }

    public Caller caller() {
        var c = callerOrNull();
        if (c == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "SIGN_IN", "Sign in to continue.");
        return c;
    }

    /** Has an account, whatever its state. Only for reading, exporting, deleting or appealing. */
    public Caller.Account account() {
        var a = caller().account();
        if (a == null) throw ApiException.forbidden("REGISTER", "Finish creating your account first.");
        return a;
    }

    public Caller.Account member() {
        var a = account();
        if (a.status().equals("SUSPENDED")) throw ApiException.forbidden("SUSPENDED", "This account is suspended. You can appeal.");
        if (!caller().identity().emailVerified()) throw ApiException.forbidden("VERIFY_EMAIL", "Confirm your email address first.");
        return a;
    }

    /** The viewer if they are a member in good standing, otherwise null: they see what a visitor sees. */
    public Caller.Account memberOrNull() {
        var c = callerOrNull();
        return c == null || c.account() == null || !c.identity().emailVerified() || !c.account().status().equals("ACTIVE") ? null : c.account();
    }

    /** Holds a staff role, before the authenticator check. Only the MFA screens use this. */
    public Caller.Account staffBeforeMfa() {
        var a = member();
        if (!a.staff()) throw ApiException.forbidden("NOT_ALLOWED", "You do not have permission to do this.");
        return a;
    }

    public Caller.Account staff(String permission) {
        var a = staffBeforeMfa();
        if (caller().staffSession() == null) throw ApiException.forbidden("MFA_REQUIRED", "Enter a code from your authenticator app.");
        if (!a.permissions().contains(permission)) throw ApiException.forbidden("NOT_ALLOWED", "You do not have permission to do this.");
        return a;
    }

    /** For actions that change someone else's access: the authenticator code must be recent. */
    public Caller.Account staffRecently(String permission) {
        var a = staff(permission);
        if (caller().staffSession().verifiedAt().isBefore(time.now().minusMinutes(SENSITIVE_MINUTES))) {
            throw ApiException.forbidden("MFA_AGAIN", "Enter a fresh code from your authenticator app to do this.");
        }
        return a;
    }
}
