package com.resonance.organisations;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class OrgDtos {
    private OrgDtos() {}

    private static final String URL = "^$|^https?://[^\\s<>\"]{3,300}$";

    public record CreateInput(
            @NotBlank(message = "Enter the organisation's name.") @Size(min = 2, max = 120) String name,
            @NotBlank(message = "Choose a type.") String typeCode,
            @NotNull(message = "Choose a country.") @Pattern(regexp = "[A-Z]{2}", message = "Choose a country.") String country,
            @NotNull @Pattern(regexp = URL, message = "Enter a full web address, starting with https://") String website,
            @NotNull @Size(max = 200) String summary) {}
    public record UpdateInput(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotNull @Pattern(regexp = "[A-Z]{2}") String country,
            @NotNull @Pattern(regexp = URL, message = "Enter a full web address, starting with https://") String website,
            @NotNull @Size(max = 200) String summary,
            @NotNull @Size(max = 5000) String about) {}
    public record InviteInput(@NotBlank(message = "Enter an email address.") @Email(message = "Check the email address.") @Size(max = 254) String email, @NotNull OrgRole role) {}
    public record MemberInput(@NotNull OrgRole role, @NotNull @Size(max = 80) String title) {}

    public record OrgCard(@NotNull UUID id, @NotNull String slug, @NotNull String name, @NotNull String typeName, @NotNull String categoryCode,
                          @NotNull String country, @NotNull String summary) {}
    /** `myRole` is present only for members of the organisation. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record OrgView(@NotNull UUID id, @NotNull String slug, @NotNull String name, @NotNull String typeName, @NotNull String categoryCode, @NotNull String country,
                          @NotNull String website, @NotNull String summary, @NotNull String about, OffsetDateTime verifiedAt, String verifiedBasis, OrgRole myRole) {}
    public record OrgMember(@NotNull UUID userId, @NotNull String displayName, @NotNull OrgRole role, @NotNull String title,
                            @NotNull OffsetDateTime joinedAt, OffsetDateTime affiliationConfirmedAt) {}
    public record Invitation(@NotNull UUID id, @NotNull String email, @NotNull OrgRole role, @NotNull OffsetDateTime createdAt, @NotNull OffsetDateTime expiresAt) {}
    public record Invited(@NotNull Invitation invitation, @NotNull String link, boolean emailed) {}
    public record Joined(@NotNull String slug) {}
}
