package com.resonance.staff;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class StaffDtos {
    private StaffDtos() {}

    public record MfaState(boolean enrolled, OffsetDateTime sessionVerifiedAt) {}
    public record Enrolment(@NotNull String secret, @NotNull String uri) {}
    public record CodeInput(@NotBlank @Pattern(regexp = "\\s*[0-9]{3}\\s?[0-9]{3}\\s*|\\s*[A-Za-z0-9_-]{16}\\s*", message = "Enter the 6-digit code, or a recovery code.") String code) {}
    /** `recoveryCodes` is filled once, when the authenticator is first confirmed. */
    public record Session(@NotNull String token, @NotNull OffsetDateTime expiresAt, @NotNull List<String> recoveryCodes) {}

    public record Reason(@NotBlank(message = "Give a reason.") @Size(max = 1000) String reason) {}
    public record Decision(boolean approve, @NotBlank(message = "Say what you checked.") @Size(max = 1000) String note) {}

    public record StaffInviteInput(@NotBlank @Email @Size(max = 254) String email, @NotBlank String roleCode) {}
    public record StaffInvited(@NotNull UUID id, @NotNull String link, @NotNull OffsetDateTime expiresAt, boolean emailed) {}
    public record TokenInput(@NotBlank @Size(max = 100) String token) {}
    public record StaffMember(@NotNull UUID userId, @NotNull String displayName, @NotNull String email, @NotNull String roleCode, @NotNull String roleName,
                              int rank, @NotNull OffsetDateTime grantedAt, boolean mfaEnrolled) {}
    public record StaffInvitation(@NotNull UUID id, @NotNull String email, @NotNull String roleCode, @NotNull OffsetDateTime expiresAt) {}
    public record RoleOption(@NotNull String code, @NotNull String name, @NotNull String description) {}
    public record StaffList(@NotNull List<StaffMember> staff, @NotNull List<StaffInvitation> invitations, @NotNull List<RoleOption> grantable) {}

    public record AccountRow(@NotNull UUID id, @NotNull String displayName, @NotNull String email, boolean emailVerified, @NotNull String status, String suspendedReason,
                             @NotNull OffsetDateTime createdAt, OffsetDateTime lastSeenAt, String roles) {}

    public record Count(@NotNull String name, long count) {}
    public record Figures(long registered, long emailConfirmed, long verifiedPeople, long activeToday, long activeLast30Days, long newInRange, long suspended,
                          long organisations, long verifiedOrganisations, long projects, long collaborations, long publications, long posts, long opportunities, long onlineNow, @NotNull List<Count> registrationsByDay, @NotNull List<Count> countries, @NotNull List<Count> fields,
                          @NotNull List<Count> identities, @NotNull List<Count> organisationTypes, @NotNull List<Count> projectStages) {}

    public record Queues(long reports, long appeals, long verification, long terms) {}
}
