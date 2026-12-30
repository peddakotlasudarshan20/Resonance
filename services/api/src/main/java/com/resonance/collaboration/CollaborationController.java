package com.resonance.collaboration;

import static com.resonance.collaboration.CollabDtos.*;

import com.resonance.accounts.ProfileDtos.Match;
import com.resonance.accounts.ProfileReader;
import com.resonance.common.Page;
import com.resonance.security.Access;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class CollaborationController {
    public record Created(@jakarta.validation.constraints.NotNull UUID id) {}
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    public record Joined(UUID workspaceId) {}

    private final CollaborationService collaboration;
    private final ProjectService projects;
    private final ProfileReader profiles;
    private final Access access;
    private final CircleService circles;

    public CollaborationController(CollaborationService collaboration, ProjectService projects, ProfileReader profiles, Access access, CircleService circles) {
        this.collaboration = collaboration;
        this.projects = projects;
        this.profiles = profiles;
        this.access = access;
        this.circles = circles;
    }

    @GetMapping("/me/matches")
    public List<Match> matches() { return profiles.matches(access.member()); }

    @GetMapping("/circles")
    public CircleService.Circles circles() { return circles.circles(); }

    @PostMapping("/circles")
    public Created startCircle(@Valid @RequestBody CircleService.CircleInput in) { return new Created(circles.start(in)); }

    /** The workspace, once everyone has said yes. */
    @PostMapping("/circles/{id}/join")
    public Joined joinCircle(@PathVariable UUID id) { return new Joined(circles.join(id)); }

    @PostMapping("/circles/{id}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveCircle(@PathVariable UUID id) { circles.leave(id); }

    @GetMapping("/requests")
    public List<RequestView> requests() { return collaboration.requests(); }

    @GetMapping("/connections")
    public List<Connection> connections() { return collaboration.connections(); }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ask(@Valid @RequestBody RequestInput in) { collaboration.ask(in); }

    @PostMapping("/requests/{id}/accept")
    public Created acceptRequest(@PathVariable UUID id) { return new Created(collaboration.accept(id)); }

    @PostMapping("/requests/{id}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void declineRequest(@PathVariable UUID id) { collaboration.decline(id); }

    @PostMapping("/requests/{id}/withdraw")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdrawRequest(@PathVariable UUID id) { collaboration.withdraw(id); }

    @GetMapping("/workspaces")
    public List<WorkspaceView> workspaces() { return collaboration.workspaces(); }

    @GetMapping("/workspaces/{id}")
    public WorkspaceDetail workspace(@PathVariable UUID id, @RequestParam(required = false) UUID after) { return collaboration.workspace(id, after); }

    @PostMapping("/workspaces/{id}/messages")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void send(@PathVariable UUID id, @Valid @RequestBody MessageInput in) { collaboration.send(id, in); }

    @PostMapping("/workspaces/{id}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveWorkspace(@PathVariable UUID id) { collaboration.leave(id); }

    @GetMapping("/projects")
    public Page<ProjectCard> projects(@RequestParam(required = false) @Size(max = 100) String q, @RequestParam(required = false) String field,
                                      @RequestParam(defaultValue = "false") boolean mine, @RequestParam(defaultValue = "0") int page) {
        return projects.search(q, field, mine, page);
    }

    @PostMapping("/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public Created createProject(@Valid @RequestBody ProjectInput in) { return new Created(projects.create(in)); }

    @GetMapping("/projects/{id}")
    public ProjectView project(@PathVariable UUID id) { return projects.view(id); }

    @PutMapping("/projects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveProject(@PathVariable UUID id, @Valid @RequestBody ProjectInput in) { projects.save(id, in); }

    @DeleteMapping("/projects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProject(@PathVariable UUID id) { projects.delete(id); }

    @PostMapping("/projects/{id}/updates")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addUpdate(@PathVariable UUID id, @Valid @RequestBody ProjectUpdateInput in) { projects.addUpdate(id, in); }
}
