package com.resonance.common;

import jakarta.validation.constraints.NotNull;
import java.util.Arrays;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** The ways a project can move forward, each with its own stages. Only a migration changes them, so they are read once. */
@Component
public class Tracks {
    public record Stage(@NotNull String code, @NotNull String name, boolean needsLink, String needsKind) {}
    public record Track(@NotNull String code, @NotNull String name, @NotNull String description, @NotNull List<String> kinds, @NotNull List<Stage> stages) {}
    /** One stage in its place. {@code step} counts from one. */
    public record Place(Track track, Stage stage, int step, String kindRefusal) {}

    private record TrackRow(String code, String name, String description, String kinds) {}
    private record StageRow(String code, String trackCode, String name, boolean needsLink, String needsKind, String kindRefusal) {}
    private record All(List<Track> tracks, java.util.Map<String, Place> places) {}

    private final JdbcClient db;
    private volatile All all;

    public Tracks(JdbcClient db) { this.db = db; }

    public List<Track> all() { return load().tracks; }

    public Place place(String stage) {
        var p = load().places.get(stage);
        if (p == null) throw ApiException.invalid("BAD_CHOICE", "Choose one of the listed stages.");
        return p;
    }

    public Track track(String code) {
        return load().tracks.stream().filter(t -> t.code.equals(code)).findFirst()
                .orElseThrow(() -> ApiException.invalid("BAD_CHOICE", "Choose one of the listed ways of working."));
    }

    private All load() {
        var known = all;
        if (known != null) return known;
        var stages = db.sql("select code, track_code, name, needs_link, needs_kind, kind_refusal from project_stage order by track_code, sort_order").query(StageRow.class).list();
        var tracks = db.sql("select code, name, description, array_to_string(kinds, ',') as kinds from project_track order by sort_order").query(TrackRow.class).list().stream()
                .map(t -> new Track(t.code, t.name, t.description, Arrays.asList(t.kinds.split(",")),
                        stages.stream().filter(s -> s.trackCode.equals(t.code)).map(s -> new Stage(s.code, s.name, s.needsLink, s.needsKind)).toList()))
                .toList();
        var refusals = stages.stream().filter(s -> s.kindRefusal != null).collect(Collectors.toMap(StageRow::code, StageRow::kindRefusal));
        var places = tracks.stream().flatMap(t -> t.stages.stream().map(s -> new Place(t, s, t.stages.indexOf(s) + 1, refusals.get(s.code))))
                .collect(Collectors.toUnmodifiableMap(p -> p.stage.code, Function.identity()));
        return all = new All(tracks, places);
    }
}
