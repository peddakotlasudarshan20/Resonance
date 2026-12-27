package com.resonance.accounts;

import static com.resonance.accounts.ProfileDtos.*;

import com.resonance.common.Page;
import com.resonance.security.Access;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class AccountController {
    private final AccountService accounts;
    private final ProfileReader profiles;
    private final BlockService blocks;
    private final PortfolioService portfolio;
    private final Access access;

    public AccountController(AccountService accounts, ProfileReader profiles, BlockService blocks, PortfolioService portfolio, Access access) {
        this.accounts = accounts;
        this.profiles = profiles;
        this.blocks = blocks;
        this.portfolio = portfolio;
        this.access = access;
    }

    @PostMapping("/accounts/register")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(@Valid @RequestBody RegisterInput in) { accounts.register(in); }

    @GetMapping("/me")
    public Me me() { return accounts.me(); }

    @PutMapping("/me/profile")
    public Me save(@Valid @RequestBody ProfileInput in) {
        accounts.saveProfile(in);
        return accounts.me();
    }

    @PostMapping("/me/sign-out-everywhere")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void signOutEverywhere() { accounts.signOutEverywhere(); }

    @GetMapping("/me/export")
    public Map<String, Object> export() { return accounts.export(); }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete() { accounts.delete(); }

    @GetMapping("/me/blocks")
    public List<Named> blocks() { return blocks.list(); }

    @PutMapping("/me/blocks/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void block(@PathVariable UUID userId) { blocks.block(userId); }

    @DeleteMapping("/me/blocks/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unblock(@PathVariable UUID userId) { blocks.unblock(userId); }

    @GetMapping("/members")
    public Page<MemberCard> search(@RequestParam(required = false) @Size(max = 100) String q, @RequestParam(required = false) String field,
                                   @RequestParam(required = false) String skill, @RequestParam(defaultValue = "0") int page) {
        return profiles.search(q, field, skill, page, access.memberOrNull());
    }

    /** The photos behind a page of cards, apart from the cards because those are asked for again every few seconds. */
    @GetMapping("/members/photos")
    public List<MemberPhoto> photos(@RequestParam @Size(max = Page.SIZE) List<UUID> ids) { return profiles.photos(ids, access.memberOrNull()); }

    @GetMapping("/members/{id}")
    public ProfileView member(@PathVariable UUID id) { return profiles.view(id, access.memberOrNull()); }

    @GetMapping("/me/publications")
    public List<Publication> publications() { return portfolio.publications(); }

    @PostMapping("/me/publications")
    public Publication addPublication(@Valid @RequestBody PublicationInput in) { return portfolio.addPublication(in); }

    @DeleteMapping("/me/publications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePublication(@PathVariable UUID id) { portfolio.deletePublication(id); }

    @GetMapping("/me/achievements")
    public List<Achievement> achievements() { return portfolio.achievements(); }

    @PostMapping("/me/achievements")
    public Achievement addAchievement(@Valid @RequestBody AchievementInput in) { return portfolio.addAchievement(in); }

    @DeleteMapping("/me/achievements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAchievement(@PathVariable UUID id) { portfolio.deleteAchievement(id); }
}
