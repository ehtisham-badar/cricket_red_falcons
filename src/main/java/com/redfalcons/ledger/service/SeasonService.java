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
     * {@code advance}: what each player pays up front ("" or null for not set yet); {@code carry}: what the team owes
     * players who carry on (their pay back from the old season), by player id, entered as a payment in the new one.
     */
    public record NewSeason(String archiveName, String name, Integer ballsPerOver, String leagueUrl, List<String> keep,
                            Integer matchCount, String fee, String advance, Map<String, String> carry) {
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

    public SeasonService(SeasonRepository seasons, LedgerService ledger, ObjectMapper json, ArchivedSeasons archived,
                         LeagueFeedService league, TournamentScorecards scorecards, SquadService squads,
                         jakarta.persistence.EntityManager em, NewsService news) {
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
     * Archives the current season, then starts the next: the chosen players carry on with their profiles (the
     * others stay in the archive and can be brought back later); attendance, payments, expenses, matches, stats,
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
        archive(archiveName);

        Set<String> keep = new HashSet<>(req.keep() == null ? List.of() : req.keep());
        String from = archiveName.trim();
        String today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Karachi")).toString();
        List<PlayerDto> players = cur.players().stream().filter(p -> keep.contains(p.id())).map(p -> new PlayerDto(
                p.id(), p.name(), p.role(), "", p.tournament(), Map.of(), carried(req.carry(), p.id(), from, today), p.phone(), p.battingHand(), p.bowlingArm(),
                p.bowlingStyle(), p.keeper(), p.captain(), p.viceCaptain(), p.jersey(), p.photoAt(), p.jerseyName(), p.profileAt(),
                p.shirtSize(), p.kitAt(), false, p.shirt())).toList();
        SettingsDto s = cur.settings();
        SettingsDto settings = new SettingsDto(s.currency(), s.maxPerMatch(), s.roundUp(), s.payBank(), s.payTitle(), s.payAccount(),
                s.viewerAccess(), s.statsVisibility(), s.daysVisibility(), s.showNextMatch(), s.showFixtures(), s.adminShowFixtures(),
                bpo, null);
        // The save below replaces rows with bulk deletes, so it must not find the ones just read still loaded.
        em.flush();
        em.clear();
        TournamentDto tour = new TournamentDto(name, req.fee() == null ? "" : req.fee(), req.advance() == null ? "" : req.advance(), List.of(),
                req.matchCount() != null ? req.matchCount() : cur.tournament().matchCount());
        ledger.save(new LedgerDto(cur.app(), cur.version(), cur.savedAt(), players, Map.of(), List.of(new TrainingDto("t1", "")),
                Map.of(), tour, settings, Map.of(), Map.of(), List.of(), Map.of(), List.of(), List.of()));
        // The old season's league is in the archive now; the new one starts from its own page (or none yet).
        ledger.setLeagueUrl(page);
        league.startOver();
        if (name.toLowerCase(Locale.ROOT).matches(".*season\\s*0?2\\b.*")) news.welcomeSeason2Once(players.stream().map(PlayerDto::name).toList());
        return ledger.load();
    }

    /** A player's pay back from the old season as their first payment of the new one (none when nothing is owed). */
    private static List<LedgerDto.PaymentDto> carried(Map<String, String> carry, String playerId, String from, String today) {
        String v = carry == null ? null : carry.get(playerId);
        if (v == null || v.isBlank()) return List.of();
        java.math.BigDecimal amount;
        try {
            amount = new java.math.BigDecimal(v.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("A carried-over amount isn't a number.");
        }
        if (amount.signum() <= 0) return List.of();
        if (amount.compareTo(new java.math.BigDecimal("1000000")) > 0) throw new IllegalArgumentException("A carried-over amount is too large.");
        String note = ("Pay back carried over from " + from).substring(0, Math.min(200, ("Pay back carried over from " + from).length()));
        return List.of(new LedgerDto.PaymentDto("carry-" + playerId, today, amount.stripTrailingZeros().toPlainString(), "Carry-over", note, null));
    }

    @Transactional
    public boolean delete(String id) {
        if (!seasons.existsById(id)) return false;
        seasons.deleteById(id);
        archived.changed();
        return true;
    }
}
