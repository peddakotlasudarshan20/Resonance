package com.resonance.accounts;

import static com.resonance.accounts.ProfileDtos.*;

import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.security.Access;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A member's own publications and achievements: a short, self-reported CV, not peer-reviewed by Resonance. */
@Service
public class PortfolioService {
    static final int MOST_ITEMS = 100;

    private final Access access;
    private final ProfileReader reader;
    private final JdbcClient db;
    private final Time time;

    public PortfolioService(Access access, ProfileReader reader, JdbcClient db, Time time) {
        this.access = access;
        this.reader = reader;
        this.db = db;
        this.time = time;
    }

    @Transactional(readOnly = true)
    public List<Publication> publications() { return reader.publications(access.member().id()); }

    @Transactional
    public Publication addPublication(PublicationInput in) {
        var me = access.member().id();
        if (count("user_publication", me) >= MOST_ITEMS) throw ApiException.conflict("TOO_MANY", "You have reached the publication limit.");
        var id = UUID.randomUUID();
        var title = in.title().strip();
        var authors = in.authors().strip();
        var venue = in.venue().strip();
        var kind = in.kind() == null ? "PAPER" : in.kind();
        var summary = in.summary() == null ? "" : in.summary().strip();
        db.sql("insert into user_publication (id, user_id, title, authors, venue, year, url, kind, summary, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(id, me, title, authors, venue, in.year(), in.url(), kind, summary, time.now()).update();
        return new Publication(id, title, authors, venue, in.year(), in.url(), kind, summary);
    }

    @Transactional
    public void deletePublication(UUID id) {
        int n = db.sql("delete from user_publication where id = ? and user_id = ?").params(id, access.member().id()).update();
        if (n == 0) throw ApiException.notFound("That publication");
    }

    @Transactional(readOnly = true)
    public List<Achievement> achievements() { return reader.achievements(access.member().id()); }

    @Transactional
    public Achievement addAchievement(AchievementInput in) {
        var me = access.member().id();
        if (count("user_achievement", me) >= MOST_ITEMS) throw ApiException.conflict("TOO_MANY", "You have reached the achievement limit.");
        var id = UUID.randomUUID();
        var title = in.title().strip();
        var description = in.description().strip();
        db.sql("insert into user_achievement (id, user_id, title, description, year, created_at) values (?, ?, ?, ?, ?, ?)")
                .params(id, me, title, description, in.year(), time.now()).update();
        return new Achievement(id, title, description, in.year());
    }

    @Transactional
    public void deleteAchievement(UUID id) {
        int n = db.sql("delete from user_achievement where id = ? and user_id = ?").params(id, access.member().id()).update();
        if (n == 0) throw ApiException.notFound("That achievement");
    }

    private int count(String table, UUID userId) {
        return db.sql("select count(*) from " + table + " where user_id = ?").param(userId).query(Integer.class).single();
    }
}
