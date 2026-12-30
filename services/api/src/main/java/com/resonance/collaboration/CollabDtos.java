package com.resonance.collaboration;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.resonance.accounts.ProfileDtos.FieldRef;
import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.common.Tracks.Track;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class CollabDtos {
    private CollabDtos() {}

    /** Which of these a project offers depends on its track. */
    public enum Kind { NOTE, THEORY, SIMULATION, EXPERIMENT, REVIEW, DESIGN, BUILD, TEST, RELEASE, DATA, ANALYSIS }
    public enum Link { SENT, RECEIVED, CONNECTED }

    public record RequestInput(@NotNull UUID toId, UUID projectId,
                               @NotBlank(message = "Say why you are writing.") @Size(max = 1000) String message) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record RequestView(@NotNull UUID id, @NotNull UUID otherId, @NotNull String otherName, boolean incoming, UUID projectId, String projectTitle,
                              @NotNull String message, @NotNull String status, UUID workspaceId, @NotNull OffsetDateTime createdAt) {}

    /** How things stand with one other person, so that nobody is offered a request they have already sent or been given. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Connection(@NotNull UUID personId, UUID projectId, @NotNull Link state, @NotNull UUID requestId, UUID workspaceId) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record WorkspaceView(@NotNull UUID id, UUID projectId, String projectTitle, @NotNull String people, String lastMessage, OffsetDateTime lastAt, int unread) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record WorkspaceDetail(@NotNull UUID id, UUID projectId, String projectTitle, @NotNull List<Named> members, @NotNull List<MessageView> messages) {}
    public record MessageView(@NotNull UUID id, @NotNull UUID authorId, @NotNull String authorName, @NotNull String body, @NotNull OffsetDateTime createdAt) {}
    public record MessageInput(@NotBlank(message = "Write something first.") @Size(max = 4000) String body) {}

    public record ProjectInput(
            @NotBlank(message = "Give the project a title.") @Size(min = 3, max = 140, message = "Use 3 to 140 characters.") String title,
            @NotNull @Size(max = 2000) String problem, @NotNull @Size(max = 6000) String description, @NotNull @Size(max = 2000) String objective,
            UUID fieldId,
            /** Left out: a new project starts on the track of its field, and an existing one stays where it is. */
            @Size(max = 40) String track,
            @NotNull @Pattern(regexp = "MEMBERS|TEAM") String visibility,
            @NotNull @Size(max = 12, message = "Choose up to 12.") List<@NotNull UUID> skillIds,
            /** Whether checked companies and laboratories in this field may hear about its milestones. Left out: no. */
            Boolean industryOpen) {}
    /** Without a stage, the update is about the stage the project is at. */
    public record ProjectUpdateInput(@Size(max = 40) String stage, @NotNull Kind kind, @NotBlank(message = "Say what happened.") @Size(max = 4000) String body,
                              @NotNull @Size(max = 500) @Pattern(regexp = "|https?://\\S+", message = "Start the link with https://") String link) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProjectCard(@NotNull UUID id, @NotNull String title, @NotNull String problem, @NotNull String stage, @NotNull String stageName, int step, int steps, @NotNull String trackName, @NotNull String visibility, String fieldName, String fieldSlug,
                              @NotNull UUID ownerId, @NotNull String ownerName, @NotNull List<String> skills, int people, @NotNull OffsetDateTime updatedAt) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record UpdateView(@NotNull UUID id, String authorName, @NotNull String stage, @NotNull String stageName, @NotNull Kind kind, @NotNull String body, @NotNull String link, @NotNull OffsetDateTime createdAt) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProjectView(@NotNull UUID id, @NotNull String title, @NotNull String problem, @NotNull String description, @NotNull String objective, @NotNull String stage, @NotNull Track track,
                              @NotNull String visibility, FieldRef field, @NotNull UUID ownerId, @NotNull List<Named> skills, @NotNull List<Named> team,
                              @NotNull List<UpdateView> updates, boolean mine, boolean onTeam, boolean industryOpen, UUID workspaceId, @NotNull OffsetDateTime createdAt) {}
}
