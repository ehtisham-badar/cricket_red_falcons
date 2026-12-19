package com.redfalcons.ledger.web;

import com.redfalcons.ledger.model.NewsPost;
import com.redfalcons.ledger.service.NewsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** The News tab: everyone can read; only the admin can add, edit or delete. */
@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsService news;
    private final AdminAuth auth;
    private final com.redfalcons.ledger.service.NewsWriter writer;

    public NewsController(NewsService news, AdminAuth auth, com.redfalcons.ledger.service.NewsWriter writer) {
        this.news = news;
        this.auth = auth;
        this.writer = writer;
    }

    public record Brief(String brief) {
    }

    /** A draft post (title, tag, text) written by AI from the admin's brief; nothing is posted. Admin only. */
    @PostMapping("/draft")
    public ResponseEntity<?> draft(@RequestHeader(value = LedgerController.TOKEN_HEADER, required = false) String token,
                                   @RequestBody Brief b) {
        if (!auth.isValidToken(token)) return forbidden();
        try {
            return ResponseEntity.ok(writer.draft(b == null ? null : b.brief()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (com.redfalcons.ledger.service.NewsWriter.Unavailable e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("error", e.getMessage()));
        }
    }

    public record Draft(String title, String tag, String body, Boolean pinned) {
    }

    public record Row(String id, String title, String tag, String body, boolean pinned, String createdAt, String updatedAt, String playerId,
                      String image) {
        static Row of(NewsPost p) {
            return new Row(p.getId(), p.getTitle(), p.getTag(), p.getBody(), p.isPinned(), p.getCreatedAt(), p.getUpdatedAt(), p.getPlayerId(),
                    p.getImage());
        }
    }

    /** The current season's news, or with {@code season} an archived season's. */
    @GetMapping
    public List<Row> list(@org.springframework.web.bind.annotation.RequestParam(required = false) String season) {
        return news.list(season == null || season.isBlank() ? null : season).stream().map(Row::of).toList();
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestHeader(value = LedgerController.TOKEN_HEADER, required = false) String token,
                                    @RequestBody Draft d) {
        if (!auth.isValidToken(token)) return forbidden();
        try {
            return ResponseEntity.ok(Row.of(news.create(d.title(), d.tag(), d.body(), Boolean.TRUE.equals(d.pinned()))));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@RequestHeader(value = LedgerController.TOKEN_HEADER, required = false) String token,
                                    @PathVariable String id, @RequestBody Draft d) {
        if (!auth.isValidToken(token)) return forbidden();
        try {
            return news.update(id, d.title(), d.tag(), d.body(), Boolean.TRUE.equals(d.pinned()))
                    .<ResponseEntity<?>>map(p -> ResponseEntity.ok(Row.of(p)))
                    .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No such news post.")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    public record Pin(Boolean pinned) {
    }

    /** Pin or unpin a post without marking it edited. */
    @PutMapping("/{id}/pin")
    public ResponseEntity<?> pin(@RequestHeader(value = LedgerController.TOKEN_HEADER, required = false) String token,
                                 @PathVariable String id, @RequestBody Pin body) {
        if (!auth.isValidToken(token)) return forbidden();
        return news.pin(id, Boolean.TRUE.equals(body.pinned()))
                .<ResponseEntity<?>>map(p -> ResponseEntity.ok(Row.of(p)))
                .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No such news post.")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@RequestHeader(value = LedgerController.TOKEN_HEADER, required = false) String token,
                                    @PathVariable String id) {
        if (!auth.isValidToken(token)) return forbidden();
        return news.delete(id) ? ResponseEntity.ok(Map.of("deleted", id))
                : ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No such news post."));
    }

    private static ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only the admin can change the news."));
    }
}
