package com.resonance.organisations;

import static com.resonance.organisations.OrgDtos.*;

import com.resonance.common.Page;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class OrganisationController {
    private final OrganisationService organisations;

    public OrganisationController(OrganisationService organisations) { this.organisations = organisations; }

    @PostMapping("/organisations")
    @ResponseStatus(HttpStatus.CREATED)
    public OrgView create(@Valid @RequestBody CreateInput in, @RequestHeader(name = "Idempotency-Key", required = false) String key) {
        return organisations.create(in, key);
    }

    @GetMapping("/organisations")
    public Page<OrgCard> organisations(@RequestParam(required = false) String category, @RequestParam(required = false) @Size(max = 100) String q,
                                       @RequestParam(defaultValue = "0") int page) {
        return organisations.search(category, q, page);
    }

    @GetMapping("/organisations/{slug}")
    public OrgView organisation(@PathVariable String slug) { return organisations.view(slug); }

    @PutMapping("/organisations/{slug}")
    public OrgView update(@PathVariable String slug, @Valid @RequestBody UpdateInput in) { return organisations.update(slug, in); }

    @DeleteMapping("/organisations/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String slug) { organisations.delete(slug); }

    @GetMapping("/organisations/{slug}/members")
    public Page<OrgMember> members(@PathVariable String slug, @RequestParam(defaultValue = "0") int page) { return organisations.members(slug, page); }

    @PutMapping("/organisations/{slug}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateMember(@PathVariable String slug, @PathVariable UUID userId, @Valid @RequestBody MemberInput in) { organisations.updateMember(slug, userId, in); }

    @DeleteMapping("/organisations/{slug}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable String slug, @PathVariable UUID userId) { organisations.removeMember(slug, userId); }

    @PutMapping("/organisations/{slug}/members/{userId}/affiliation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@PathVariable String slug, @PathVariable UUID userId) { organisations.confirmAffiliation(slug, userId, true); }

    @DeleteMapping("/organisations/{slug}/members/{userId}/affiliation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@PathVariable String slug, @PathVariable UUID userId) { organisations.confirmAffiliation(slug, userId, false); }

    @GetMapping("/organisations/{slug}/invitations")
    public Page<Invitation> invitations(@PathVariable String slug, @RequestParam(defaultValue = "0") int page) { return organisations.invitations(slug, page); }

    @PostMapping("/organisations/{slug}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public Invited invite(@PathVariable String slug, @Valid @RequestBody InviteInput in) { return organisations.invite(slug, in); }

    @DeleteMapping("/organisations/{slug}/invitations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable String slug, @PathVariable UUID id) { organisations.revokeInvitation(slug, id); }

    @PostMapping("/invitations/{id}/accept")
    public Joined accept(@PathVariable UUID id) { return organisations.answer(id, true); }

    @PostMapping("/invitations/{id}/decline")
    public Joined decline(@PathVariable UUID id) { return organisations.answer(id, false); }
}
