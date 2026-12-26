package com.resonance.accounts;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUsers extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByFirebaseUid(String firebaseUid);
}
