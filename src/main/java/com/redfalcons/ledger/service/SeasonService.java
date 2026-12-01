package com.redfalcons.ledger.service;

import com.redfalcons.ledger.model.Season;
import com.redfalcons.ledger.repo.SeasonRepository;
import com.redfalcons.ledger.web.LedgerDto;
import com.redfalcons.ledger.web.LedgerDto.PlayerDto;
import com.redfalcons.ledger.web.LedgerDto.SettingsDto;
import com.redfalcons.ledger.web.LedgerDto.TournamentDto;
import com.redfalcons.ledger.web.LedgerDto.TrainingDto;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.*;

/**
 * Archived seasons: copies of the whole ledger, with the league as the Tournament tab showed it, viewed
 * read-only later. Starting a new season archives the current one and clears the ledger for the next.
 */
@Service
public class SeasonService {

    /** A season in the archive list (without its data). */
    public record SeasonInfo(String id, String name, String archivedAt) {
    }

    /** A player from an archived season who isn't in the current squad, with the seasons they played in. */
    public record PastPlayer(PlayerDto player, List<String> seasons) {
    }

    /**
     * {@code archiveName}: the name the current season is archived under; {@code name}: the new season's
     * (its tournament name); {@code ballsPerOver}: 5 or 6; {@code leagueUrl}: its Crickslab page ("" or null for
     * none yet); {@code keep}: the squad players who carry on (the rest stay in the archive); {@code matchCount}:
     * the matches the league fee covers (null keeps the current number); {@code fee}: the team's league fee and
     * {@code advance}: what each player pays up front ("" or null for not set yet).
     */
    public record NewSeason(String archiveName, String name, Integer ballsPerOver, String leagueUrl, List<String> keep,
                            Integer matchCount, String fee, String advance) {
    }

    private final SeasonRepository seasons;
    private final LedgerService ledger;
    private final ObjectMapper json;
    private final ArchivedSeasons archived;
    private final LeagueFeedService league;
    private final TournamentScorecards scorecards;
    private final SquadService squads;
    private final jakarta.persistence.EntityManager em;
    private final NewsService news;
    private final com.redfalcons.ledger.repo.SettingRepository settingsRepo;

    public SeasonService(SeasonRepository seasons, LedgerService ledger, ObjectMapper json, ArchivedSeasons archived,
                         LeagueFeedService league, TournamentScorecards scorecards, SquadService squads,
                         jakarta.persistence.EntityManager em, NewsService news, com.redfalcons.ledger.repo.SettingRepository settingsRepo) {
        this.settingsRepo = settingsRepo;
        this.em = em;
        this.news = news;
        this.seasons = seasons;
        this.ledger = ledger;
        this.json = json;
        this.archived = archived;
        this.league = league;
        this.scorecards = scorecards;
        this.squads = squads;
    }

    @Transactional(readOnly = true)
    public List<SeasonInfo> list() {
        return seasons.findAll(Sort.by(Sort.Direction.DESC, "archivedAt")).stream()
                .map(s -> new SeasonInfo(s.getId(), s.getName(), s.getArchivedAt())).toList();
    }

    /** Saves the current ledger and league as a season (admin only). */
    @Transactional
    public SeasonInfo archive(String name) {
        String clean = name == null ? "" : name.trim();
        if (clean.isEmpty()) clean = "Season";
        if (clean.length() > 120) clean = clean.substring(0, 120);
        Map<String, Object> tour = new LinkedHashMap<>();
        tour.put("league", league.summary());
        tour.put("scorecards", scorecards.stored());
        tour.put("squads", squads.list().stream().map(s -> Map.of("key", s.getKey(), "team", s.getName(),
                "players", s.getPlayers().isEmpty() ? List.of() : List.of(s.getPlayers().split("\n")), "updatedAt", s.getUpdatedAt())).toList());
        Season s = new Season(UUID.randomUUID().toString(), clean, Instant.now().toString(),
                json.writeValueAsString(ledger.load()), json.writeValueAsString(tour));
        seasons.save(s);
        archived.changed();
        return new SeasonInfo(s.getId(), s.getName(), s.getArchivedAt());
    }

    /**
     * An archived season as this viewer may see it. A signed-in account ({@code account}) that wasn't one of that
     * season's squad sees it as a guest: the squad's names, matches and results, no money.
     */
    @Transactional(readOnly = true)
    public Optional<LedgerDto> get(String id, boolean admin, String viewerId, boolean account) {
        return seasons.findById(id).map(s -> {
            LedgerDto d = json.readValue(s.getData(), LedgerDto.class);
            if (admin) return d;
            boolean listed = viewerId != null && d.players() != null && d.players().stream().anyMatch(p -> p.id().equals(viewerId));
            return account && !listed ? LedgerService.guestView(d) : LedgerService.forViewer(d, false, viewerId);
        });
    }

    /**
     * The admin's edits to a past season: the ledger as the app sends it replaces the archived one, part by part.
     * A part the app leaves out (null) keeps what is archived, and so does a setting it leaves out.
     */
    @Transactional
    @SuppressWarnings("unchecked")
    public Optional<LedgerDto> update(String id, LedgerDto in) {
        if (in == null || in.players() == null) throw new IllegalArgumentException("This isn't a ledger.");
        return seasons.findById(id).map(s -> {
            Map<String, Object> stored = json.readValue(s.getData(), LinkedHashMap.class);
            Map<String, Object> sent = json.convertValue(in, LinkedHashMap.class);
            sent.forEach((k, v) -> {
                if (v == null) return;
                if ("settings".equals(k) && v instanceof Map<?, ?> m && stored.get(k) instanceof Map<?, ?> old) {
                    Map<String, Object> merged = new LinkedHashMap<>((Map<String, Object>) old);
                    m.forEach((sk, sv) -> { if (sv != null) merged.put((String) sk, sv); });
                    stored.put(k, merged);
                } else {
                    stored.put(k, v);
                }
            });
            stored.put("savedAt", Instant.now().toString());
            s.setData(json.writeValueAsString(stored));
            archived.changed();
            return json.readValue(s.getData(), LedgerDto.class);
        });
    }

    /** The archived league summary (the Tournament tab), or "unavailable" for a season archived without one. */
    @Transactional(readOnly = true)
    public Optional<Object> league(String id) {
        return seasons.findById(id).map(s -> part(s, "league", Map.of("available", false)));
    }

    /** One archived league match's scorecard. */
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public Optional<Object> scorecard(String id, String matchId) {
        return seasons.findById(id).map(s -> {
            Object card = ((Map<String, Object>) part(s, "scorecards", Map.of())).get(matchId);
            return card != null ? card : Map.of("available", false, "message", "No scorecard was kept for this match.");
        });
    }

    /** The other teams' squads as they were that season. */
    @Transactional(readOnly = true)
    public Optional<Object> squads(String id) {
        return seasons.findById(id).map(s -> part(s, "squads", List.of()));
    }

    private Object part(Season s, String key, Object none) {
        if (s.getLeague() == null) return none;
        Object v = json.readValue(s.getLeague(), LinkedHashMap.class).get(key);
        return v == null ? none : v;
    }

    /**
     * Players of archived seasons who aren't in the current squad, newest details first (admin only: the
     * details include phone numbers), so the admin can bring them back.
     */
    @Transactional(readOnly = true)
    public List<PastPlayer> pastPlayers() {
        Set<String> current = new HashSet<>();
        LedgerDto now = ledger.load();
        now.players().forEach(p -> current.add(p.id()));
        Map<String, PlayerDto> latest = new LinkedHashMap<>();
        Map<String, List<String>> playedIn = new HashMap<>();
        for (ArchivedSeasons.Archived a : archived.all()) {
            if (a.ledger().players() == null) continue;
            for (PlayerDto p : a.ledger().players()) {
                if (current.contains(p.id())) continue;
                latest.remove(p.id());
                latest.put(p.id(), p); // the latest season's details, and that season's place in the order
                playedIn.computeIfAbsent(p.id(), k -> new ArrayList<>()).add(a.season().getName());
            }
        }
        List<PastPlayer> out = new ArrayList<>();
        latest.values().forEach(p -> out.add(new PastPlayer(p, playedIn.get(p.id()))));
        out.sort(Comparator.comparing(x -> x.player().name().toLowerCase(Locale.ROOT)));
        return out;
    }

    /**
     * Archives the current season, then starts the next: the chosen players (maybe none yet) carry on with their
     * profiles (the others stay in the archive and are added from Team later); no money or history comes along:
     * attendance, payments, expenses, matches, stats,
     * orders and the league fee start empty; the format and the tournament page are the new season's.
     */
    @Transactional
    public LedgerDto startNew(NewSeason req) {
        if (req == null) throw new IllegalArgumentException("Fill in the new season.");
        String name = req.name() == null ? "" : req.name().trim().replaceAll("\\s+", " ");
        if (name.isEmpty()) throw new IllegalArgumentException("Give the new season a name.");
        if (name.length() > 80) throw new IllegalArgumentException("Keep the season's name under 80 characters.");
        int bpo = req.ballsPerOver() == null ? 6 : req.ballsPerOver();
        if (bpo != 5 && bpo != 6) throw new IllegalArgumentException("Pick 5 or 6 balls an over.");
        if (req.matchCount() != null && (req.matchCount() < 1 || req.matchCount() > 50)) {
            throw new IllegalArgumentException("The league fee covers 1 to 50 matches.");
        }
        String page = LedgerService.checkLeagueUrl(req.leagueUrl());
        LedgerDto cur = ledger.load();
        String archiveName = req.archiveName() == null || req.archiveName().isBlank()
                ? (cur.tournament().name().isBlank() ? "Season" : cur.tournament().name()) : req.archiveName();
        SeasonInfo old = archive(archiveName);
        news.moveToSeason(old.id()); // the old season's News goes with it

        Set<String> keep = new HashSet<>(req.keep() == null ? List.of() : req.keep());
        List<PlayerDto> players = cur.players().stream().filter(p -> keep.contains(p.id())).map(p -> new PlayerDto(
                p.id(), p.name(), p.role(), "", p.tournament(), Map.of(), List.of(), p.phone(), p.battingHand(), p.bowlingArm(),
                p.bowlingStyle(), p.keeper(), p.captain(), p.viceCaptain(), p.jersey(), p.photoAt(), p.jerseyName(), p.profileAt(),
                p.shirtSize(), p.kitAt(), false, p.shirt())).toList();
        SettingsDto s = cur.settings();
        SettingsDto settings = new SettingsDto(s.currency(), s.maxPerMatch(), s.roundUp(), s.payBank(), s.payTitle(), s.payAccount(),
                s.viewerAccess(), s.statsVisibility(), s.daysVisibility(), s.showNextMatch(), s.showFixtures(), s.adminShowFixtures(),
                bpo, null, false, false); // no shirts and no Divide money in a new season
        // The save below replaces rows with bulk deletes, so it must not find the ones just read still loaded.
        em.flush();
        em.clear();
        TournamentDto tour = new TournamentDto(name, req.fee() == null ? "" : req.fee(), req.advance() == null ? "" : req.advance(), List.of(),
                req.matchCount() != null ? req.matchCount() : cur.tournament().matchCount());
        ledger.save(new LedgerDto(cur.app(), cur.version(), cur.savedAt(), players, Map.of(), List.of(),
                Map.of(), tour, settings, Map.of(), Map.of(), List.of(), Map.of(), List.of(), List.of()));
        // The old season's league is in the archive now; the new one starts from its own page (or none yet).
        ledger.setLeagueUrl(page);
        league.startOver();
        settingsRepo.save(new com.redfalcons.ledger.model.Setting(Season2Repair.DONE, "true")); // started properly: nothing to repair
        if (name.toLowerCase(Locale.ROOT).matches(".*season\\s*0?2\\b.*")) news.welcomeSeason2Once(players.stream().map(PlayerDto::name).toList());
        return ledger.load();
    }

    /**
     * Once, for a Season 2 started before seasons had these switches: no shirts and no Divide money in it. Only when
     * a season has been archived and the live one is Season 2, and the admin hasn't set either switch yet.
     */
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void season2SwitchesOnce() {
        if (seasons.count() == 0 || settingsRepo.existsById(LedgerService.SHIRTS_ON) || settingsRepo.existsById(LedgerService.DIVIDE_ON)) return;
        String name = settingsRepo.findById("tournamentName").map(com.redfalcons.ledger.model.Setting::getValue).orElse("");
        if (!name.toLowerCase(Locale.ROOT).matches(".*season\\s*0?2\\b.*")) return;
        settingsRepo.save(new com.redfalcons.ledger.model.Setting(LedgerService.SHIRTS_ON, "false"));
        settingsRepo.save(new com.redfalcons.ledger.model.Setting(LedgerService.DIVIDE_ON, "false"));
    }

    /** Once: News of a Season 2 started before News was per season goes with Season 1 (see NewsService). */
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void season1NewsOnce() {
        if (settingsRepo.existsById("newsPerSeason")) return;
        String name = settingsRepo.findById("tournamentName").map(com.redfalcons.ledger.model.Setting::getValue).orElse("");
        List<Season> all = seasons.findAll(Sort.by(Sort.Direction.DESC, "archivedAt"));
        if (!all.isEmpty() && name.toLowerCase(Locale.ROOT).matches(".*season\\s*0?2\\b.*")) {
            news.moveOlderToSeason(all.get(0).getId(), all.get(0).getArchivedAt());
        }
        // Before Season 2 starts there is nothing to move: starting it moves the News then.
        if (!all.isEmpty()) settingsRepo.save(new com.redfalcons.ledger.model.Setting("newsPerSeason", "true"));
    }

    @Transactional
    public boolean delete(String id) {
        if (!seasons.existsById(id)) return false;
        seasons.deleteById(id);
        archived.changed();
        return true;
    }
}
