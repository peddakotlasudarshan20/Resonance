package com.resonance.trust;

import static com.resonance.trust.TrustDtos.*;

import com.resonance.accounts.ReferenceController.TermKind;
import com.resonance.common.Page;
import com.resonance.staff.StaffDtos.Decision;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class TrustController {
    private final TrustService trust;

    public TrustController(TrustService trust) { this.trust = trust; }

    @GetMapping("/me/verification") public List<MyVerification> mine() { return trust.myVerification(); }

    @PostMapping("/me/verification")
    @ResponseStatus(HttpStatus.CREATED)
    public void request(@Valid @RequestBody PersonVerificationInput in) { trust.requestPerson(in); }

    @PostMapping("/organisations/{slug}/verification")
    @ResponseStatus(HttpStatus.CREATED)
    public void requestOrganisation(@PathVariable String slug, @Valid @RequestBody EvidenceInput in) { trust.requestOrganisation(slug, in); }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public void report(@Valid @RequestBody ReportInput in) { trust.report(in); }

    @GetMapping("/me/appeals") public List<MyAppeal> appeals() { return trust.myAppeals(); }

    @PostMapping("/me/appeals")
    @ResponseStatus(HttpStatus.CREATED)
    public void appeal(@Valid @RequestBody AppealInput in) { trust.appeal(in); }

    @GetMapping("/staff/verification") public Page<VerificationItem> verification(@RequestParam(defaultValue = "0") int page) { return trust.verificationQueue(page); }
    @GetMapping("/staff/reports") public Page<ReportItem> reports(@RequestParam(defaultValue = "0") int page) { return trust.reportQueue(page); }
    @GetMapping("/staff/appeals") public Page<AppealItem> appealQueue(@RequestParam(defaultValue = "0") int page) { return trust.appealQueue(page); }
    @GetMapping("/staff/terms") public Page<TermItem> terms(@RequestParam(defaultValue = "0") int page) { return trust.termQueue(page); }

    @PostMapping("/staff/verification/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decideVerification(@PathVariable UUID id, @Valid @RequestBody Decision in) { trust.decideVerification(id, in); }

    @PostMapping("/staff/reports/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resolve(@PathVariable UUID id, @Valid @RequestBody Decision in) { trust.resolveReport(id, in); }

    @PostMapping("/staff/appeals/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decideAppeal(@PathVariable UUID id, @Valid @RequestBody Decision in) { trust.decideAppeal(id, in); }

    @PostMapping("/staff/terms/{kind}/{id}/approve")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void approve(@PathVariable TermKind kind, @PathVariable UUID id) { trust.decideTerm(kind, id, true); }

    @PostMapping("/staff/terms/{kind}/{id}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decline(@PathVariable TermKind kind, @PathVariable UUID id) { trust.decideTerm(kind, id, false); }
}
