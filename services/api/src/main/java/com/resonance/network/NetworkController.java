package com.resonance.network;

import static com.resonance.network.NetworkDtos.*;

import com.resonance.collaboration.CollabDtos.ProjectCard;
import com.resonance.collaboration.CollaborationController.Created;
import com.resonance.collaboration.ProjectService;
import com.resonance.common.Page;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class NetworkController {
    public record RemoveInput(@NotBlank(message = "Say why.") @Size(max = 1000) String reason) {}

    private final CommunityService communities;
    private final OpportunityService opportunities;
    private final DiscoveryService discovery;
    private final Notifier notifier;
    private final ProjectService projects;

    public NetworkController(CommunityService communities, OpportunityService opportunities, DiscoveryService discovery, Notifier notifier, ProjectService projects) {
        this.communities = communities;
        this.opportunities = opportunities;
        this.discovery = discovery;
        this.notifier = notifier;
        this.projects = projects;
    }

    @GetMapping("/feed")
    public List<FeedItem> feed(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime before) { return discovery.feed(before); }
    @GetMapping("/search")
    public Found search(@RequestParam @Size(max = 100) String q) { return discovery.search(q); }
    @GetMapping("/papers")
    public Page<Paper> papers(@RequestParam(required = false) @Size(max = 100) String q, @RequestParam(required = false) String field, @RequestParam(defaultValue = "0") int page) { return discovery.papers(q, field, page); }
    @GetMapping("/projects/{id}/related")
    public List<ProjectCard> related(@PathVariable UUID id) { return projects.related(id); }

    @GetMapping("/notices")
    public Notices notices() { return notifier.mine(); }
    @PostMapping("/notices/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readNotices() { notifier.readAll(); }

    @GetMapping("/communities")
    public List<Community> communities() { return communities.communities(); }
    @PutMapping("/communities/{id}/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void join(@PathVariable UUID id) { communities.join(id, true); }
    @DeleteMapping("/communities/{id}/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveCommunity(@PathVariable UUID id) { communities.join(id, false); }

    @GetMapping("/posts")
    public Page<PostCard> posts(@RequestParam(required = false) String community, @RequestParam(required = false) @Size(max = 100) String q, @RequestParam(required = false) String kind,
                                @RequestParam(defaultValue = "false") boolean top, @RequestParam(defaultValue = "0") int page) { return communities.posts(community, q, kind, top, page); }
    @PostMapping("/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public Created writePost(@Valid @RequestBody PostInput in) { return new Created(communities.write(in)); }
    @GetMapping("/posts/{id}")
    public PostView post(@PathVariable UUID id) { return communities.post(id); }
    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePost(@PathVariable UUID id) { communities.deletePost(id); }
    @PostMapping("/posts/{id}/comments")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void comment(@PathVariable UUID id, @Valid @RequestBody CommentInput in) { communities.comment(id, in); }
    @PutMapping("/posts/{id}/vote")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void votePost(@PathVariable UUID id) { communities.votePost(id, true); }
    @DeleteMapping("/posts/{id}/vote")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unvotePost(@PathVariable UUID id) { communities.votePost(id, false); }
    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@PathVariable UUID id) { communities.deleteComment(id); }
    @PutMapping("/comments/{id}/vote")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void voteComment(@PathVariable UUID id) { communities.voteComment(id, true); }
    @DeleteMapping("/comments/{id}/vote")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unvoteComment(@PathVariable UUID id) { communities.voteComment(id, false); }
    @PostMapping("/staff/posts/{id}/remove")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removePost(@PathVariable UUID id, @Valid @RequestBody RemoveInput in) { communities.remove(id, in.reason()); }

    @GetMapping("/opportunities")
    public Page<Opportunity> opportunities(@RequestParam(required = false) @Size(max = 100) String q, @RequestParam(required = false) String kind, @RequestParam(required = false) String field,
                                           @RequestParam(required = false) String org, @RequestParam(defaultValue = "0") int page) { return opportunities.search(q, kind, field, org, page); }
    @PostMapping("/organisations/{slug}/opportunities")
    @ResponseStatus(HttpStatus.CREATED)
    public Created publish(@PathVariable String slug, @Valid @RequestBody OpportunityInput in) { return new Created(opportunities.publish(slug, in)); }
    @DeleteMapping("/opportunities/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeOpportunity(@PathVariable UUID id) { opportunities.remove(id); }
    @PostMapping("/opportunities/{id}/interest")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void interested(@PathVariable UUID id, @Valid @RequestBody InterestInput in) { opportunities.interested(id, in); }
    @GetMapping("/opportunities/{id}/interest")
    public List<Interest> interest(@PathVariable UUID id) { return opportunities.interest(id); }

    @GetMapping("/organisations/{slug}/network")
    public OrgNetwork network(@PathVariable String slug) { return opportunities.network(slug); }
    @PutMapping("/organisations/{slug}/follow")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void follow(@PathVariable String slug) { opportunities.follow(slug, true); }
    @DeleteMapping("/organisations/{slug}/follow")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unfollow(@PathVariable String slug) { opportunities.follow(slug, false); }
    @PutMapping("/organisations/{slug}/fields")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void fields(@PathVariable String slug, @Valid @RequestBody FieldsInput in) { opportunities.fields(slug, in); }
}
