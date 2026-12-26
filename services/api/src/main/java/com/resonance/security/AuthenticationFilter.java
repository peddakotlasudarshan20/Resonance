package com.resonance.security;

import com.resonance.common.ApiErrors;
import com.resonance.common.Time;
import com.resonance.common.Tokens;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/** Turns a Firebase ID token into a {@link Caller}. A bad token is refused, never treated as "not signed in". */
@Component
public class AuthenticationFilter extends OncePerRequestFilter {
    public static final String STAFF_HEADER = "X-Staff-Session";

    record Row(UUID id, String displayName, String email, boolean emailVerified, String status, OffsetDateTime sessionsValidAfter,
               OffsetDateTime lastSeenAt, String roles, String permissions, int rank) {}

    private final IdentityProvider identities;
    private final JdbcClient db;
    private final Time time;
    private final ObjectMapper json;
    private final RateLimitFilter rate;

    public AuthenticationFilter(IdentityProvider identities, JdbcClient db, Time time, ObjectMapper json, RateLimitFilter rate) {
        this.identities = identities;
        this.db = db;
        this.time = time;
        this.json = json;
        this.rate = rate;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null) {
            chain.doFilter(request, response);
            return;
        }
        var identity = header.startsWith("Bearer ") ? identities.verify(header.substring(7)) : null;
        if (identity == null || identity.email() == null) {
            refuse(response, "BAD_TOKEN", "Your session is not valid. Sign in again.");
            return;
        }
        if (!rate.allowAccount(request, response, identity.uid())) return;
        var row = load(identity.uid());
        if (row != null && row.sessionsValidAfter != null
                && !identity.signedInAt().isAfter(row.sessionsValidAfter.toInstant())) {
            refuse(response, "SESSION_ENDED", "You signed out everywhere. Sign in again.");
            return;
        }
        Caller.Account account = null;
        Caller.StaffSession staff = null;
        if (row != null) {
            account = new Caller.Account(row.id, row.displayName, identity.email(), row.status, split(row.roles), split(row.permissions), row.rank);
            touch(row, identity);
            String token = request.getHeader(STAFF_HEADER);
            if (account.staff() && token != null) {
                staff = db.sql("select verified_at from staff_session where token_hash = ? and user_id = ? and expires_at > ?")
                        .params(Tokens.sha256(token), row.id, time.now()).query(OffsetDateTime.class).optional()
                        .map(Caller.StaffSession::new).orElse(null);
            }
        }
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new Caller(identity, account, staff), null, List.of()));
        chain.doFilter(request, response);
    }

    private Row load(String uid) {
        return db.sql("""
                select u.id, u.display_name, u.email, u.email_verified, u.status, u.sessions_valid_after, u.last_seen_at,
                       coalesce(string_agg(distinct r.code, ','), '') as roles,
                       coalesce(string_agg(distinct p.permission_code, ','), '') as permissions,
                       coalesce(max(r.rank), 0) as rank
                from app_user u
                left join user_platform_role ur on ur.user_id = u.id
                left join platform_role r on r.code = ur.role_code
                left join platform_role_permission p on p.role_code = r.code
                where u.firebase_uid = ? group by u.id""")
                .param(uid).query(Row.class).optional().orElse(null);
    }

    /** Keeps the email copy and daily activity current, writing at most once every 15 minutes per member. */
    private void touch(Row row, VerifiedIdentity identity) {
        var now = time.now();
        boolean emailChanged = !row.email.equals(identity.email()) || row.emailVerified != identity.emailVerified();
        boolean newDay = row.lastSeenAt == null || !row.lastSeenAt.toLocalDate().equals(now.toLocalDate());
        if (!emailChanged && !newDay && row.lastSeenAt.isAfter(now.minusMinutes(15))) return;
        db.sql("update app_user set last_seen_at = ?, email = ?, email_verified = ? where id = ?")
                .params(now, identity.email(), identity.emailVerified(), row.id).update();
        if (newDay) db.sql("insert into daily_activity values (?, ?) on conflict do nothing").params(now.toLocalDate(), row.id).update();
    }

    private static Set<String> split(String csv) {
        return csv.isEmpty() ? Set.of() : Arrays.stream(csv.split(",")).collect(Collectors.toUnmodifiableSet());
    }

    private void refuse(HttpServletResponse response, String code, String message) throws IOException {
        response.setStatus(401);
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        json.writeValue(response.getWriter(), ApiErrors.problem(HttpStatus.UNAUTHORIZED, code, message));
    }
}
