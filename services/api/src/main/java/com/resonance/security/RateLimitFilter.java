package com.resonance.security;

import com.resonance.common.ApiErrors;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Fixed one-minute windows, held in memory. Visitors are counted by address. Members are counted by account in
 * {@link AuthenticationFilter}, because a whole university can share one address; for them the address only has a
 * high ceiling, which bounds forged tokens. Each instance counts alone, so the true ceiling is the limit times
 * the instance count; that is acceptable for the pilot.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {
    static final int READS = 300;
    static final int WRITES = 60;
    /** How many busy members one shared address may carry. */
    static final int SHARED = 20;

    private final ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
    private final Clock clock;
    private final ObjectMapper json;
    private volatile long window;

    public RateLimitFilter(Clock clock, ObjectMapper json) {
        this.clock = clock;
        this.json = json;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest r) {
        return !r.getRequestURI().startsWith("/api/") || r.getMethod().equals("OPTIONS");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean signedIn = request.getHeader("Authorization") != null;
        if (allow(request, response, (signedIn ? "shared " : "visitor ") + request.getRemoteAddr(), signedIn ? SHARED : 1)) chain.doFilter(request, response);
    }

    /** Counts one request against a verified account. When it is over the limit the answer is already written. */
    boolean allowAccount(HttpServletRequest request, HttpServletResponse response, String uid) throws IOException {
        return shouldNotFilter(request) || allow(request, response, "account " + uid, 1);
    }

    private boolean allow(HttpServletRequest request, HttpServletResponse response, String who, int times) throws IOException {
        long now = clock.millis() / 60_000;
        if (now != window) {
            window = now;
            counts.clear();
        }
        boolean read = request.getMethod().equals("GET") || request.getMethod().equals("HEAD");
        if (counts.merge((read ? "r " : "w ") + who, 1, Integer::sum) <= (read ? READS : WRITES) * times) return true;
        response.setStatus(429);
        response.setHeader("Retry-After", "60");
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(response.getWriter(), ApiErrors.problem(HttpStatus.TOO_MANY_REQUESTS, "SLOW_DOWN", "Too many requests. Wait a minute and try again."));
        return false;
    }
}
