package com.resonance.accounts;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface Profiles extends JpaRepository<Profile, UUID> {}
