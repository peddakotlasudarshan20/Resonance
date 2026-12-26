package com.resonance.accounts;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.hibernate.annotations.DynamicUpdate;

// DynamicUpdate: the request filter also writes last_seen_at and email, and must not be overwritten.
@Entity
@Table(name = "app_user")
@DynamicUpdate
public class AppUser {
    @Id private UUID id;
    private String firebaseUid;
    private String email;
    private boolean emailVerified;
    private String displayName;
    private LocalDate dateOfBirth;
    private String status = "ACTIVE";
    private String suspendedReason;
    private OffsetDateTime termsAcceptedAt;
    private OffsetDateTime onboardedAt;
    private OffsetDateTime sessionsValidAfter;
    private OffsetDateTime createdAt;
    @Version private long version;

    protected AppUser() {}

    public AppUser(String firebaseUid, String email, boolean emailVerified, String displayName, LocalDate dateOfBirth, OffsetDateTime now) {
        this.id = UUID.randomUUID();
        this.firebaseUid = firebaseUid;
        this.email = email;
        this.emailVerified = emailVerified;
        this.displayName = displayName;
        this.dateOfBirth = dateOfBirth;
        this.termsAcceptedAt = now;
        this.createdAt = now;
    }

    public UUID id() { return id; }
    public String firebaseUid() { return firebaseUid; }
    public String email() { return email; }
    public boolean emailVerified() { return emailVerified; }
    public String displayName() { return displayName; }
    public LocalDate dateOfBirth() { return dateOfBirth; }
    public String status() { return status; }
    public String suspendedReason() { return suspendedReason; }
    public OffsetDateTime onboardedAt() { return onboardedAt; }
    public OffsetDateTime createdAt() { return createdAt; }

    public void rename(String name) { displayName = name; }
    public void onboarded(OffsetDateTime now) { if (onboardedAt == null) onboardedAt = now; }
    public void endSessions(OffsetDateTime now) { sessionsValidAfter = now; }
    public void suspend(String reason) { status = "SUSPENDED"; suspendedReason = reason; }
    public void reinstate() { status = "ACTIVE"; suspendedReason = null; }
}
