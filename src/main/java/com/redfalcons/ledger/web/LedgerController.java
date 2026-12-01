package com.redfalcons.ledger.web;

import com.redfalcons.ledger.service.LedgerService;
import com.redfalcons.ledger.service.ManagerAccessService;
import com.redfalcons.ledger.service.SeasonService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class LedgerController {

    static final String TOKEN_HEADER = "X-Admin-Token";
    /** The player id a viewer says they are; with viewer access "own", only their payments are sent. */
    static final String VIEWER_HEADER = "X-Viewer";

    private final LedgerService service;
    private final SeasonService seasons;
    private final AdminAuth auth;
    private final ManagerAccessService managers;

    public LedgerController(LedgerService service, SeasonService seasons, AdminAuth auth, ManagerAccessService managers) {
        this.service = service;
        this.seasons = seasons;
        this.auth = auth;
        this.managers = managers;
    }

    public record ArchiveRequest(String name) {
    }

    private static final ResponseEntity<?> FORBIDDEN = ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(Map.of("error", "View-only access. Only the admin can make changes."));

    /**
     * The ledger is for the team: the admin, a manager, or a signed-in player whose account is linked to a squad
     * player (X-Viewer is then set from their sign-in by {@link AccountFilter}). An account not linked yet gets the
     * Home tab's share only; anyone not signed in is asked to sign in.
     */
    private boolean canRead(String token, String manager, String viewer) {
        return auth.isValidToken(token) || (viewer != null && !viewer.isBlank()) || managers.find(manager).isPresent();
    }

    private static final ResponseEntity<?> SIGN_IN = ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(Map.of("error", "Sign in to see the team's ledger.", "signIn", true));

    /** The signed-in account behind the request (one that has set its password), or null. */
    private static com.redfalcons.ledger.model.UserAccount account(jakarta.servlet.http.HttpServletRequest request) {
        return request.getAttribute(AccountFilter.ACCOUNT) instanceof com.redfalcons.ledger.model.UserAccount a && !a.isMustChange() ? a : null;
    }

    /** Past seasons are for the team, and for every signed-in account (a player from an earlier season may not be in this squad). */
    private boolean canReadSeasons(String token, String manager, String viewer, jakarta.servlet.http.HttpServletRequest request) {
        return canRead(token, manager, viewer) || account(request) != null;
    }

    private static final ResponseEntity<?> NO_SEASON = ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No such season."));

    @GetMapping("/seasons")
    public ResponseEntity<?> listSeasons(@RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                         @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                         @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                         jakarta.servlet.http.HttpServletRequest request) {
        if (!canReadSeasons(token, manager, viewer, request)) return SIGN_IN;
        return ResponseEntity.ok(seasons.list());
    }

    /**
     * An archived season. A signed-in player sees it as the squad player their account is linked to, even one who
     * isn't in the current squad; an account that wasn't in that season's squad sees it as a guest.
     */
    @GetMapping("/seasons/{id}")
    public ResponseEntity<?> season(@PathVariable String id,
                                    @RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                    @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                    @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                    jakarta.servlet.http.HttpServletRequest request) {
        if (!canReadSeasons(token, manager, viewer, request)) return SIGN_IN;
        var a = account(request);
        String who = a != null ? a.getPlayerId() : viewer;
        return seasons.get(id, auth.isValidToken(token), who, a != null && !auth.isValidToken(token))
                .<ResponseEntity<?>>map(ResponseEntity::ok).orElse(NO_SEASON);
    }

    /** Admin: save edits to a past season (the app's ledger for that season). */
    @PutMapping("/seasons/{id}")
    public ResponseEntity<?> updateSeason(@PathVariable String id,
                                          @RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                          @RequestBody LedgerDto body) {
        if (!auth.isValidToken(token)) return FORBIDDEN;
        try {
            return seasons.update(id, body).<ResponseEntity<?>>map(ResponseEntity::ok).orElse(NO_SEASON);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** The archived season's league (table, results, leaders), as its Tournament tab showed it. */
    @GetMapping("/seasons/{id}/league")
    public ResponseEntity<?> seasonLeague(@PathVariable String id,
                                          @RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                          @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                          @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                          jakarta.servlet.http.HttpServletRequest request) {
        if (!canReadSeasons(token, manager, viewer, request)) return SIGN_IN;
        return seasons.league(id).<ResponseEntity<?>>map(ResponseEntity::ok).orElse(NO_SEASON);
    }

    @GetMapping("/seasons/{id}/scorecards/{matchId}")
    public ResponseEntity<?> seasonScorecard(@PathVariable String id, @PathVariable String matchId,
                                             @RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                             @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                             @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                             jakarta.servlet.http.HttpServletRequest request) {
        if (!canReadSeasons(token, manager, viewer, request)) return SIGN_IN;
        return seasons.scorecard(id, matchId).<ResponseEntity<?>>map(ResponseEntity::ok).orElse(NO_SEASON);
    }

    @GetMapping("/seasons/{id}/squads")
    public ResponseEntity<?> seasonSquads(@PathVariable String id,
                                          @RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                          @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                          @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                          jakarta.servlet.http.HttpServletRequest request) {
        if (!canReadSeasons(token, manager, viewer, request)) return SIGN_IN;
        return seasons.squads(id).<ResponseEntity<?>>map(ResponseEntity::ok).orElse(NO_SEASON);
    }

    /** Admin: players of past seasons who aren't in the current squad, to bring back. */
    @GetMapping("/seasons/past-players")
    public ResponseEntity<?> pastPlayers(@RequestHeader(value = TOKEN_HEADER, required = false) String token) {
        if (!auth.isValidToken(token)) return FORBIDDEN;
        return ResponseEntity.ok(seasons.pastPlayers());
    }

    /** Admin: archive the current season and start the next one. Returns the new season's ledger. */
    @PostMapping("/seasons/new")
    public ResponseEntity<?> newSeason(@RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                       @RequestBody(required = false) SeasonService.NewSeason req) {
        if (!auth.isValidToken(token)) return FORBIDDEN;
        try {
            return ResponseEntity.ok(seasons.startNew(req));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/seasons")
    public ResponseEntity<?> archive(@RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                     @RequestBody(required = false) ArchiveRequest req) {
        if (!auth.isValidToken(token)) return FORBIDDEN;
        return ResponseEntity.ok(seasons.archive(req == null ? null : req.name()));
    }

    @DeleteMapping("/seasons/{id}")
    public ResponseEntity<?> deleteSeason(@PathVariable String id,
                                          @RequestHeader(value = TOKEN_HEADER, required = false) String token) {
        if (!auth.isValidToken(token)) return FORBIDDEN;
        return seasons.delete(id) ? ResponseEntity.ok(Map.of("deleted", id))
                : ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No such season."));
    }

    @GetMapping("/ledger")
    public ResponseEntity<?> get(@RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                 @RequestHeader(value = ManagerController.MANAGER_HEADER, required = false) String manager,
                                 @RequestHeader(value = VIEWER_HEADER, required = false) String viewer,
                                 jakarta.servlet.http.HttpServletRequest request) {
        if (canRead(token, manager, viewer)) return ResponseEntity.ok(service.load(auth.isValidToken(token), viewer));
        // Signed in but not linked to a squad player yet: just what the Home tab needs.
        if (request.getAttribute(AccountFilter.ACCOUNT) instanceof com.redfalcons.ledger.model.UserAccount a && !a.isMustChange()) {
            return ResponseEntity.ok(service.loadForGuest());
        }
        return SIGN_IN;
    }

    @PutMapping("/ledger")
    public ResponseEntity<?> put(@RequestHeader(value = TOKEN_HEADER, required = false) String token,
                                 @RequestBody LedgerDto body) {
        if (!auth.isValidToken(token)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "View-only access. Only the admin can make changes."));
        }
        try {
            return ResponseEntity.ok(service.save(body));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
