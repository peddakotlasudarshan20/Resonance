package com.resonance.collaboration;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.network.Notifier;
import com.resonance.security.Access;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Tasks, notes and files of a workspace. The first line of every method asks whether you belong to it. */
@RestController
@RequestMapping("/api/v1/workspaces/{space}")
@Transactional
public class WorkspaceTools {
    static final int MOST_BYTES = 4_000_000;
    static final long MOST_BYTES_TOGETHER = 60_000_000;
    static final int MOST_ITEMS = 300;
    /** Nothing a browser or an operating system would run by itself. */
    static final Set<String> ALLOWED = Set.of("pdf", "doc", "docx", "odt", "rtf", "txt", "md", "tex", "bib", "ppt", "pptx", "odp", "xls", "xlsx", "ods", "csv", "tsv", "json", "xml", "yaml", "yml",
            "png", "jpg", "jpeg", "gif", "webp", "mp3", "m4a", "ogg", "wav", "webm", "mp4", "zip", "gz", "7z", "tar", "py", "ipynb", "r", "m", "mat", "c", "cpp", "h", "java", "ts", "sql", "stl", "step", "dxf", "kicad_pcb", "sch");

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Task(@NotNull UUID id, @NotNull String title, UUID assigneeId, String assigneeName, LocalDate dueOn, boolean done) {}
    public record TaskInput(@NotBlank(message = "Say what has to be done.") @Size(max = 200) String title, UUID assigneeId, LocalDate dueOn, boolean done) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Note(@NotNull UUID id, @NotNull String title, @NotNull String body, String editorName, @NotNull OffsetDateTime updatedAt, int version) {}
    /** `version` is the one that was open while writing. A newer one on the server means somebody else wrote in between. */
    public record NoteInput(@NotBlank(message = "Give the note a title.") @Size(max = 160) String title, @NotNull @Size(max = 20000) String body, int version) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record FileView(@NotNull UUID id, @NotNull String name, int size, String uploaderName, boolean mine, @NotNull OffsetDateTime createdAt) {}
    public record Tools(@NotNull List<Task> tasks, @NotNull List<Note> notes, @NotNull List<FileView> files) {}
    record Stored(String name, byte[] content) {}

    private final Access access;
    private final JdbcClient db;
    private final Time time;
    private final Notifier notifier;

    public WorkspaceTools(Access access, JdbcClient db, Time time, Notifier notifier) {
        this.access = access;
        this.db = db;
        this.time = time;
        this.notifier = notifier;
    }

    @GetMapping("/tools")
    public Tools tools(@PathVariable UUID space) {
        var me = enter(space);
        return new Tools(
                db.sql("select t.id, t.title, t.assignee_id, u.display_name as assignee_name, t.due_on, t.done_at is not null as done from workspace_task t left join app_user u on u.id = t.assignee_id where t.workspace_id = ? order by done, t.due_on nulls last, t.created_at")
                        .param(space).query(Task.class).list(),
                db.sql("select n.id, n.title, n.body, u.display_name as editor_name, n.updated_at, n.version from workspace_note n left join app_user u on u.id = n.updated_by where n.workspace_id = ? order by n.updated_at desc")
                        .param(space).query(Note.class).list(),
                db.sql("select f.id, f.name, f.size, u.display_name as uploader_name, coalesce(f.uploader_id = ?, false) as mine, f.created_at from workspace_file f left join app_user u on u.id = f.uploader_id where f.workspace_id = ? order by f.created_at desc")
                        .params(me, space).query(FileView.class).list());
    }

    @PostMapping("/tasks")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addTask(@PathVariable UUID space, @Valid @RequestBody TaskInput in) {
        var me = enter(space);
        room("workspace_task", space);
        assignee(space, in.assigneeId());
        db.sql("insert into workspace_task values (?, ?, ?, ?, ?, ?, ?)").params(Arrays.asList(UUID.randomUUID(), space, in.title().strip(), in.assigneeId(), in.dueOn(), in.done() ? time.now() : null, time.now())).update();
        if (in.assigneeId() != null) notifier.tell(List.of(in.assigneeId()), "TASK", me, in.title().strip(), "/app/messages/" + space + "?tab=tasks");
    }

    @PutMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveTask(@PathVariable UUID space, @PathVariable UUID id, @Valid @RequestBody TaskInput in) {
        enter(space);
        assignee(space, in.assigneeId());
        found(db.sql("update workspace_task set title = ?, assignee_id = ?, due_on = ?, done_at = case when ? then coalesce(done_at, ?) end where id = ? and workspace_id = ?")
                .params(Arrays.asList(in.title().strip(), in.assigneeId(), in.dueOn(), in.done(), time.now(), id, space)).update(), "That task");
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable UUID space, @PathVariable UUID id) {
        enter(space);
        found(db.sql("delete from workspace_task where id = ? and workspace_id = ?").params(id, space).update(), "That task");
    }

    @PostMapping("/notes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addNote(@PathVariable UUID space, @Valid @RequestBody NoteInput in) {
        var me = enter(space);
        room("workspace_note", space);
        db.sql("insert into workspace_note (id, workspace_id, title, body, updated_by, updated_at) values (?, ?, ?, ?, ?, ?)").params(UUID.randomUUID(), space, in.title().strip(), in.body(), me, time.now()).update();
    }

    @PutMapping("/notes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveNote(@PathVariable UUID space, @PathVariable UUID id, @Valid @RequestBody NoteInput in) {
        var me = enter(space);
        int saved = db.sql("update workspace_note set title = ?, body = ?, updated_by = ?, updated_at = ?, version = version + 1 where id = ? and workspace_id = ? and version = ?")
                .params(in.title().strip(), in.body(), me, time.now(), id, space, in.version()).update();
        if (saved == 0) {
            found(db.sql("select count(*) from workspace_note where id = ? and workspace_id = ?").params(id, space).query(Integer.class).single(), "That note");
            throw ApiException.conflict("CHANGED", "Someone else changed this note while you were writing. Copy your text, close it and open it again.");
        }
    }

    @DeleteMapping("/notes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNote(@PathVariable UUID space, @PathVariable UUID id) {
        enter(space);
        found(db.sql("delete from workspace_note where id = ? and workspace_id = ?").params(id, space).update(), "That note");
    }

    /** The file is the whole body of the request, and its name is in the address. */
    @PostMapping(value = "/files", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addFile(@PathVariable UUID space, @RequestParam @Size(max = 200) String name, @RequestBody byte[] content) {
        var me = enter(space);
        String clean = name.replaceAll("[\\p{Cntrl}/\\\\]", "").strip();
        int dot = clean.lastIndexOf('.');
        if (dot < 1 || !ALLOWED.contains(clean.substring(dot + 1).toLowerCase(Locale.ROOT))) throw ApiException.invalid("BAD_FILE", "That kind of file cannot be shared here. Put it in a zip file.");
        if (content.length > MOST_BYTES) throw ApiException.invalid("TOO_BIG", "Files can be up to 4 MB. Share a link to larger ones.");
        room("workspace_file", space);
        long used = db.sql("select coalesce(sum(size), 0) from workspace_file where workspace_id = ?").param(space).query(Long.class).single();
        if (used + content.length > MOST_BYTES_TOGETHER) throw ApiException.conflict("FULL", "This workspace has used its 60 MB. Delete a file first.");
        db.sql("insert into workspace_file values (?, ?, ?, ?, ?, ?, ?)").params(UUID.randomUUID(), space, me, clean, content.length, content, time.now()).update();
        notifier.tell(db.sql("select user_id from workspace_member where workspace_id = ?").param(space).query(UUID.class).list(), "FILE", me, clean, "/app/messages/" + space + "?tab=files");
    }

    /** Always a download, never shown by the API's own address, whatever the file claims to be. */
    @GetMapping("/files/{id}")
    public ResponseEntity<byte[]> file(@PathVariable UUID space, @PathVariable UUID id) {
        enter(space);
        var f = db.sql("select name, content from workspace_file where id = ? and workspace_id = ?").params(id, space).query(Stored.class).optional().orElseThrow(() -> ApiException.notFound("That file"));
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM).header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(f.name, StandardCharsets.UTF_8).build().toString()).body(f.content);
    }

    @DeleteMapping("/files/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFile(@PathVariable UUID space, @PathVariable UUID id) {
        var me = enter(space);
        found(db.sql("delete from workspace_file where id = ? and workspace_id = ? and uploader_id = ?").params(id, space, me).update(), "Your file");
    }

    private UUID enter(UUID space) {
        var me = access.member().id();
        if (!db.sql("select exists (select 1 from workspace_member where workspace_id = ? and user_id = ?)").params(space, me).query(Boolean.class).single()) throw ApiException.notFound("That workspace");
        return me;
    }
    private void assignee(UUID space, UUID user) {
        if (user != null && !db.sql("select exists (select 1 from workspace_member where workspace_id = ? and user_id = ?)").params(space, user).query(Boolean.class).single()) {
            throw ApiException.invalid("BAD_CHOICE", "That person is not in this workspace.");
        }
    }
    private void room(String table, UUID space) {
        if (db.sql("select count(*) from " + table + " where workspace_id = ?").param(space).query(Integer.class).single() >= MOST_ITEMS) throw ApiException.conflict("TOO_MANY", "This workspace is full. Delete something first.");
    }
    private static void found(int n, String what) { if (n == 0) throw ApiException.notFound(what); }
}
