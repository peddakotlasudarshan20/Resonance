package com.resonance.accounts;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ProfileDtos {
    private ProfileDtos() {}

    public enum Section { ABOUT, BACKGROUND, SKILLS, GOALS, LOCATION, AVAILABILITY }
    public enum Visibility { PUBLIC, MEMBERS, CONNECTIONS, PRIVATE }

    public record RegisterInput(
            @NotBlank(message = "Enter your name.") @Size(max = 80, message = "Use 80 characters or fewer.") String displayName,
            @NotNull(message = "Enter your date of birth.") @Past(message = "Enter a date in the past.") LocalDate dateOfBirth,
            @AssertTrue(message = "Accept the terms to continue.") boolean acceptTerms) {}

    public record ProfileInput(
            @NotBlank(message = "Enter your name.") @Size(max = 80) String displayName,
            @NotNull @Size(max = 140, message = "Use 140 characters or fewer.") String headline,
            @NotNull @Size(max = 3000) String bio,
            @NotNull @Size(max = 1000) String curiosity,
            @NotNull @Size(max = 1000) String helpNeeded,
            @NotNull @Size(max = 1000) String learningGoals,
            @NotNull @Size(max = 500) String education,
            @NotNull @Size(max = 200) String affiliation,
            @NotNull @Size(max = 2000) String experience,
            @Pattern(regexp = "[A-Z]{2}") String country,
            @Pattern(regexp = "FEW_HOURS|HALF_DAY|DAY|MORE|NOT_NOW") String availability,
            boolean openToMentoring,
            boolean discoverable,
            @NotNull @Pattern(regexp = "PUBLIC|MEMBERS|PRIVATE") String visibility,
            @NotNull @Size(max = 6, message = "Choose up to 6.") List<@NotNull String> identities,
            @NotNull @Size(max = 10, message = "Choose up to 10.") List<@NotNull @Pattern(regexp = "[a-z]{2,3}") String> languages,
            @NotNull @Size(max = 8, message = "Choose up to 8.") List<@NotNull UUID> fieldIds,
            @NotNull @Size(max = 20, message = "Choose up to 20.") List<@NotNull UUID> subtopicIds,
            @NotNull @Size(max = 30, message = "Choose up to 30.") List<@NotNull UUID> skillIds,
            @NotNull @Size(max = 30, message = "Choose up to 30.") List<@NotNull UUID> neededSkillIds,
            @NotNull Map<Section, @NotNull Visibility> sections) {}

    public record Named(UUID id, String name) {}
    public record FieldRef(UUID id, String slug, String name, int modeN, int modeM) {}
    public record Identity(String code, String name, String categoryCode, String dashboard, boolean primary) {}
    public record Badge(String kind, OffsetDateTime checkedAt, String basis) {}
    public record Affiliation(String organisationSlug, String organisationName, String title, OffsetDateTime confirmedAt) {}

    /** A hidden section is absent from the response, not blank, so nothing leaks by mistake. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProfileView(
            @NotNull UUID id, @NotNull String displayName, @NotNull String headline,
            @NotNull List<Identity> identities, @NotNull List<FieldRef> fields, @NotNull List<Named> subtopics,
            @NotNull List<Badge> badges, @NotNull List<Affiliation> affiliations, @NotNull OffsetDateTime joinedAt,
            About about, Background background, Skills skills, Goals goals, Location location, Availability availability) {
        public record About(@NotNull String bio, @NotNull String curiosity) {}
        public record Background(@NotNull String education, @NotNull String affiliation, @NotNull String experience) {}
        public record Skills(@NotNull List<Named> offers, @NotNull List<Named> needs, @NotNull String helpNeeded) {}
        public record Goals(@NotNull String learningGoals) {}
        public record Location(String country, @NotNull List<String> languages) {}
        public record Availability(String hours, boolean openToMentoring) {}
    }

    public record ProfileSettings(boolean discoverable, @NotNull String visibility, @NotNull Map<Section, Visibility> sections) {}

    public record MyOrganisation(@NotNull UUID id, @NotNull String slug, @NotNull String name, @NotNull String typeName,
                                 @NotNull String categoryCode, @NotNull String role, boolean verified) {}
    public record MyInvitation(@NotNull UUID id, @NotNull String organisationName, @NotNull String role, @NotNull OffsetDateTime expiresAt) {}

    /** `registered` is false between creating a sign-in and entering a date of birth. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Me(
            boolean registered, @NotNull String email, boolean emailVerified, String status, String suspendedReason, boolean onboarded,
            ProfileView profile, ProfileSettings settings, @NotNull List<MyOrganisation> organisations,
            @NotNull List<MyInvitation> invitations, @NotNull List<String> staffRoles, @NotNull List<String> staffPermissions) {}

    /** Why two people fit, in words. There is deliberately no score to compare people by. */
    public record Match(@NotNull MemberCard member, @NotNull List<String> theyCanHelpWith, @NotNull List<String> youCanHelpWith, @NotNull List<String> sharedFields) {}

    public record MemberCard(@NotNull UUID id, @NotNull String displayName, @NotNull String headline, @NotNull List<String> identities,
                             @NotNull List<FieldRef> fields, @NotNull List<String> offers, @NotNull List<String> needs, @NotNull List<String> badges) {}
}
