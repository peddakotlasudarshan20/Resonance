package com.resonance.accounts;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Version;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
public class Profile {
    @Id private UUID userId;
    private String headline = "";
    private String bio = "";
    private String curiosity = "";
    private String helpNeeded = "";
    private String learningGoals = "";
    private String education = "";
    private String affiliation = "";
    private String experience = "";
    private String country;
    private String availability;
    private boolean openToMentoring;
    private boolean discoverable = true;
    private String visibility = "MEMBERS";
    private String photoUrl;
    private String university = "";
    private String phone;
    private boolean phoneVerified;
    private OffsetDateTime updatedAt;
    // A Long, so Spring Data can tell a new row from an existing one when the id is assigned.
    @Version private Long version;

    protected Profile() {}

    public Profile(UUID userId, OffsetDateTime now) {
        this.userId = userId;
        this.updatedAt = now;
    }

    void apply(ProfileDtos.ProfileInput in, OffsetDateTime now) {
        headline = in.headline();
        bio = in.bio();
        curiosity = in.curiosity();
        helpNeeded = in.helpNeeded();
        learningGoals = in.learningGoals();
        education = in.education();
        affiliation = in.affiliation();
        experience = in.experience();
        country = in.country();
        availability = in.availability();
        openToMentoring = in.openToMentoring();
        discoverable = in.discoverable();
        visibility = in.visibility();
        photoUrl = in.photoUrl();
        university = in.university();
        // A changed number stops counting as verified; there is no verification flow yet.
        if (!java.util.Objects.equals(phone, in.phone())) phoneVerified = false;
        phone = in.phone();
        updatedAt = now;
    }

    public UUID userId() { return userId; }
    public String headline() { return headline; }
    public String bio() { return bio; }
    public String curiosity() { return curiosity; }
    public String helpNeeded() { return helpNeeded; }
    public String learningGoals() { return learningGoals; }
    public String education() { return education; }
    public String affiliation() { return affiliation; }
    public String experience() { return experience; }
    public String country() { return country; }
    public String availability() { return availability; }
    public boolean openToMentoring() { return openToMentoring; }
    public boolean discoverable() { return discoverable; }
    public String visibility() { return visibility; }
    public String photoUrl() { return photoUrl; }
    public String university() { return university; }
    public String phone() { return phone; }
    public boolean phoneVerified() { return phoneVerified; }
}
