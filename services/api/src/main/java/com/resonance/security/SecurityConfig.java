package com.resonance.security;

import com.resonance.common.ApiErrors;
import com.resonance.common.ResonanceProperties;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

@Configuration
public class SecurityConfig {
    /** Readable without signing in. Everything else, including any route added later, needs a token. */
    public static final String[] PUBLIC_GET = {
        "/api/v1/status", "/api/v1/reference", "/api/v1/members", "/api/v1/members/photos", "/api/v1/members/*",
        "/api/v1/organisations", "/api/v1/organisations/*", "/api/v1/organisations/*/network", "/api/v1/communities", "/api/v1/opportunities", "/actuator/health/**", "/v3/api-docs/**"
    };

    @Bean
    SecurityFilterChain chain(HttpSecurity http, AuthenticationFilter auth, AppCheckFilter appCheck, RateLimitFilter rate,
                              ResonanceProperties properties, ObjectMapper json) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(properties.webOrigin().split(",")));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key", "X-Firebase-AppCheck", AuthenticationFilter.STAFF_HEADER));
        cors.setMaxAge(Duration.ofHours(1));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);

        return http
                .cors(c -> c.configurationSource(source))
                // Tokens travel in a header, never a cookie, so a forged cross-site request carries no identity.
                .csrf(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h.contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'")))
                .addFilterBefore(auth, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(appCheck, AuthenticationFilter.class)
                .addFilterBefore(rate, AppCheckFilter.class)
                .authorizeHttpRequests(r -> r
                        .requestMatchers(HttpMethod.GET, PUBLIC_GET).permitAll()
                        .requestMatchers("/error").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(e -> e.authenticationEntryPoint((req, res, ex) -> {
                    res.setStatus(401);
                    res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                    json.writeValue(res.getWriter(), ApiErrors.problem(HttpStatus.UNAUTHORIZED, "SIGN_IN", "Sign in to continue."));
                }))
                .build();
    }

    // The filters belong to the security chain only; this stops the servlet container adding them again.
    @Bean FilterRegistrationBean<AuthenticationFilter> noAuth(AuthenticationFilter f) { return off(f); }
    @Bean FilterRegistrationBean<AppCheckFilter> noAppCheck(AppCheckFilter f) { return off(f); }
    @Bean FilterRegistrationBean<RateLimitFilter> noRate(RateLimitFilter f) { return off(f); }

    private static <T extends jakarta.servlet.Filter> FilterRegistrationBean<T> off(T filter) {
        var b = new FilterRegistrationBean<>(filter);
        b.setEnabled(false);
        return b;
    }
}
