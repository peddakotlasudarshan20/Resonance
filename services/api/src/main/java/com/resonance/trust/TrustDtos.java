package com.resonance.trust;

import com.resonance.accounts.ReferenceController.TermKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class TrustDtos {
    private TrustDtos() {}

    public enum PersonCheck { STUDENT, FACULTY, RESEARCHER, PROFESSIONAL }
    public enum ReportReason { FAKE_ACCOUNT, IMPERSONATION, HARASSMENT, SPAM, COPYRIGHT, OTHER }

    public record EvidenceInput(@NotBlank(message = "Say what we should check.") @Size(max = 2000) String note,
                                @NotNull @Pattern(regexp = "^$|^https?://[^\\s<>\"]{3,300}$", message = "Enter a full web address, starting with https://") String url) {}
    public record PersonVerificationInput(@NotNull PersonCheck kind, @NotBlank(message = "Say what we should check.") @Size(max = 2000) String note,
                                          @NotNull @Pattern(regexp = "^$|^https?://[^\\s<>\"]{3,300}$", message = "Enter a full web address, starting with https://") String url) {}
    public record MyVerification(@NotNull UUID id, @NotNull String kind, @NotNull String status, String decisionNote, @NotNull OffsetDateTime createdAt) {}
    public record VerificationItem(@NotNull UUID id, @NotNull String kind, @NotNull String subject, String email, @NotNull String evidenceNote, @NotNull String evidenceUrl, @NotNull OffsetDateTime createdAt) {}

    public record ReportInput(UUID userId, UUID organisationId, @NotNull ReportReason reason, @NotBlank(message = "Describe what happened.") @Size(max = 2000) String details) {}
    public record ReportItem(@NotNull UUID id, @NotNull String reason, @NotNull String details, UUID subjectUserId, UUID subjectOrgId, @NotNull String subject, String reporter, @NotNull OffsetDateTime createdAt) {}

    public record AppealInput(@NotBlank(message = "Tell us why.") @Size(max = 3000) String message) {}
    public record MyAppeal(@NotNull String message, @NotNull String status, String decision, @NotNull OffsetDateTime createdAt) {}
    public record AppealItem(@NotNull UUID id, @NotNull UUID userId, @NotNull String displayName, @NotNull String message, String suspendedReason, @NotNull OffsetDateTime createdAt) {}

    public record TermItem(@NotNull TermKind kind, @NotNull UUID id, @NotNull String name, String fieldName, String similar) {}
}
