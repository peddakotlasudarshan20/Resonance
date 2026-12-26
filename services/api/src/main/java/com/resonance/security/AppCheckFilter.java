package com.resonance.security;

import com.resonance.common.ApiErrors;
import com.resonance.common.ResonanceProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/** Checks that a request comes from our own app. Runs in "monitor" first, then "enforce". */
@Component
public class AppCheckFilter extends OncePerRequestFilter {
    private final String mode;
    private final JwtDecoder decoder;
    private final ObjectMapper json;

    public AppCheckFilter(ResonanceProperties p, ObjectMapper json) {
        this.mode = p.appCheck();
        this.json = json;
        if (mode.equals("off")) {
            this.decoder = null;
        } else {
            // The decoder fetches keys lazily and caches them.
            var d = NimbusJwtDecoder.withJwkSetUri("https://firebaseappcheck.googleapis.com/v1/jwks").build();
            d.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                    JwtValidators.createDefaultWithIssuer("https://firebaseappcheck.googleapis.com/" + p.firebaseProjectNumber()),
                    new JwtClaimValidator<java.util.List<String>>("aud",
                            aud -> aud != null && aud.contains("projects/" + p.firebaseProjectNumber()))));
            this.decoder = d;
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest r) {
        return decoder == null || !r.getRequestURI().startsWith("/api/") || r.getMethod().equals("OPTIONS");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = request.getHeader("X-Firebase-AppCheck");
        boolean valid = false;
        try {
            if (token != null) valid = decoder.decode(token) != null;
        } catch (JwtException e) {
            logger.debug("App Check token refused", e);
        }
        if (!valid) {
            if (mode.equals("enforce")) {
                response.setStatus(401);
                response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                json.writeValue(response.getWriter(), ApiErrors.problem(HttpStatus.UNAUTHORIZED, "APP_CHECK", "This request did not come from the Resonance app."));
                return;
            }
            logger.info("App Check would refuse " + request.getMethod() + " " + request.getRequestURI());
        }
        chain.doFilter(request, response);
    }
}
