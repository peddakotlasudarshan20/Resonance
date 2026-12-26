package com.resonance.staff;

import static com.resonance.staff.StaffDtos.*;

import com.resonance.common.AuditLog;
import com.resonance.common.Page;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/staff")
public class StaffController {
    public record AuditCheck(boolean intact, Long firstBrokenEntry) {}

    private final MfaService mfa;
    private final StaffService staff;

    public StaffController(MfaService mfa, StaffService staff) {
        this.mfa = mfa;
        this.staff = staff;
    }

    @GetMapping("/mfa") public MfaState mfa() { return mfa.state(); }
    @PostMapping("/mfa/enrol") public Enrolment enrol() { return mfa.enrol(); }
    @PostMapping("/mfa/verify") public Session verify(@Valid @RequestBody CodeInput in) { return mfa.verify(in.code()); }

    @PostMapping("/invitations/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void accept(@Valid @RequestBody TokenInput in) { staff.accept(in.token()); }

    @GetMapping("/queues") public Queues queues() { return staff.queues(); }

    @GetMapping("/figures")
    public Figures figures(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) { return staff.figures(from, to); }

    @GetMapping("/people") public StaffList people() { return staff.staff(); }

    @PostMapping("/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffInvited invite(@Valid @RequestBody StaffInviteInput in) { return staff.invite(in); }

    @DeleteMapping("/invitations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable UUID id) { staff.revokeInvitation(id); }

    @PostMapping("/people/{userId}/roles/{roleCode}/remove")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeRole(@PathVariable UUID userId, @PathVariable String roleCode, @Valid @RequestBody Reason in) { staff.removeRole(userId, roleCode, in.reason()); }

    @PostMapping("/people/{userId}/reset-mfa")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetMfa(@PathVariable UUID userId, @Valid @RequestBody Reason in) { staff.resetMfa(userId, in.reason()); }

    @GetMapping("/accounts")
    public Page<AccountRow> accounts(@RequestParam(required = false) String q, @RequestParam(required = false) String status, @RequestParam(defaultValue = "0") int page) {
        return staff.accounts(q, status, page);
    }

    @PostMapping("/accounts/{userId}/suspend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suspend(@PathVariable UUID userId, @Valid @RequestBody Reason in) { staff.suspend(userId, in.reason()); }

    @PostMapping("/accounts/{userId}/reinstate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reinstate(@PathVariable UUID userId, @Valid @RequestBody Reason in) { staff.reinstate(userId, in.reason()); }

    @GetMapping("/audit")
    public Page<AuditLog.Entry> audit(@RequestParam(defaultValue = "0") int page) { return Page.of(staff.auditPage(page), page); }

    @GetMapping("/audit/check")
    public AuditCheck check() {
        Long broken = staff.auditBreak();
        return new AuditCheck(broken == null, broken);
    }
}
