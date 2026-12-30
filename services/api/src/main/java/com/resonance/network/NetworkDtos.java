package com.resonance.network;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.resonance.accounts.ProfileDtos.MemberCard;
import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.collaboration.CollabDtos.ProjectCard;
import com.resonance.organisations.OrgDtos.OrgCard;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class NetworkDtos {
    private NetworkDtos() {}
    private static final String LINK = "|https?://\\S+";

    public enum PostKind { QUESTION, DISCUSSION, UPDATE, PAPER }
    public enum OpportunityKind { INTERNSHIP, JOB, COLLABORATION, PROBLEM, HACKATHON, COMPETITION, CONFERENCE, TRAINING, ANNOUNCEMENT }
    public enum FeedType { POST, OPPORTUNITY, PROJECT, PAPER }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Community(@NotNull UUID id, @NotNull String slug, @NotNull String name, @NotNull String description, String fieldSlug, int members, int posts, boolean joined) {}

    public record PostInput(@NotNull UUID communityId, @NotNull PostKind kind,
                            @NotBlank(message = "Give it a title.") @Size(min = 3, max = 200, message = "Use 3 to 200 characters.") String title,
                            @NotNull @Size(max = 8000) String body,
                            @NotNull @Size(max = 500) @Pattern(regexp = LINK, message = "Start the link with https://") String link) {}
    public record PostCard(@NotNull UUID id, @NotNull String communitySlug, @NotNull String communityName, @NotNull PostKind kind, @NotNull String title, @NotNull String body,
                           @NotNull String link, @NotNull UUID authorId, @NotNull String authorName, int votes, int comments, boolean voted, boolean mine, @NotNull OffsetDateTime createdAt) {}
    public record Comment(@NotNull UUID id, @NotNull UUID authorId, @NotNull String authorName, @NotNull String body, int votes, boolean voted, boolean mine, @NotNull OffsetDateTime createdAt) {}
    public record PostView(@NotNull PostCard post, @NotNull List<Comment> comments) {}
    public record CommentInput(@NotBlank(message = "Write something first.") @Size(max = 4000) String body) {}

    public record OpportunityInput(@NotNull OpportunityKind kind,
                                   @NotBlank(message = "Give it a title.") @Size(min = 3, max = 160, message = "Use 3 to 160 characters.") String title,
                                   @NotBlank(message = "Describe it.") @Size(max = 6000) String body, @NotNull @Size(max = 120) String location,
                                   @NotNull @Size(max = 500) @Pattern(regexp = LINK, message = "Start the link with https://") String link,
                                   LocalDate closesOn, UUID fieldId, @NotNull @Size(max = 12, message = "Choose up to 12.") List<@NotNull UUID> skillIds) {}
    /** `interestedCount` is only for those who manage the organisation. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Opportunity(@NotNull UUID id, @NotNull OpportunityKind kind, @NotNull String title, @NotNull String body, @NotNull String location, @NotNull String link, LocalDate closesOn,
                              String fieldName, @NotNull String orgSlug, @NotNull String orgName, @NotNull List<String> skills, boolean interested, boolean canManage, Integer interestedCount, @NotNull OffsetDateTime createdAt) {}
    public record InterestInput(@NotBlank(message = "Say why you are interested.") @Size(max = 1000) String message) {}
    public record Interest(@NotNull UUID userId, @NotNull String name, @NotNull String message, @NotNull OffsetDateTime createdAt) {}
    /** What a visitor of an organisation's page can do, and which research areas it asked to hear about. */
    public record OrgNetwork(int followers, boolean following, @NotNull List<Named> fields) {}
    public record FieldsInput(@NotNull @Size(max = 17) List<@NotNull UUID> fieldIds) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Notice(@NotNull UUID id, @NotNull String kind, String actorName, @NotNull String subject, @NotNull String path, boolean read, @NotNull OffsetDateTime createdAt) {}
    public record Notices(int unread, @NotNull List<Notice> items) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record FeedItem(@NotNull FeedType type, @NotNull UUID id, @NotNull String kind, @NotNull String title, @NotNull String body, @NotNull String link, @NotNull String path,
                           String byName, String bySource, String sourcePath, @NotNull OffsetDateTime createdAt) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Paper(@NotNull UUID id, @NotNull String title, @NotNull String authors, @NotNull String venue, Integer year, String url, @NotNull String kind, @NotNull String summary,
                        @NotNull UUID memberId, @NotNull String memberName) {}
    public record Found(@NotNull List<MemberCard> people, @NotNull List<ProjectCard> projects, @NotNull List<Paper> papers, @NotNull List<OrgCard> organisations,
                        @NotNull List<Opportunity> opportunities, @NotNull List<PostCard> posts) {}
}
