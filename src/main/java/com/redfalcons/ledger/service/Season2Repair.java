package com.redfalcons.ledger.service;

import com.redfalcons.ledger.model.Season;
import com.redfalcons.ledger.model.Setting;
import com.redfalcons.ledger.repo.MemberChargeRepository;
import com.redfalcons.ledger.repo.MatchDayRepository;
import com.redfalcons.ledger.repo.PlayerRepository;
import com.redfalcons.ledger.repo.SeasonRepository;
import com.redfalcons.ledger.repo.SettingRepository;
import com.redfalcons.ledger.repo.ShirtPaymentRepository;
import com.redfalcons.ledger.web.LedgerDto;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Season 2 was started on 30 Nov 2026 with the older "New series" button (a copy of the app cached in the
 * browser). That archived Season 1 as "Hundred Premier League · Nov 2026" but kept Season 1's shirt orders and
 * shirt maker payments, cleared the season's name, and left the News and the Season 2 settings as they were. On
 * start-up this puts it right, once, and only when a new season really has started (none of the live matches are
 * in the latest archive, which has matches).
 */
@Component
public class Season2Repair {

    static final String DONE = "season2Repaired";

    private final SeasonRepository seasons;
    private final ArchivedSeasons archived;
    private final SettingRepository settings;
    private final ShirtPaymentRepository shirtPayments;
    private final MemberChargeRepository charges;
    private final MatchDayRepository matches;
    private final PlayerRepository players;
    private final NewsService news;
    private final LeagueFeedService league;

    public Season2Repair(SeasonRepository seasons, ArchivedSeasons archived, SettingRepository settings,
                         ShirtPaymentRepository shirtPayments, MemberChargeRepository charges, MatchDayRepository matches,
                         PlayerRepository players, NewsService news, LeagueFeedService league) {
        this.league = league;
        this.seasons = seasons;
        this.archived = archived;
        this.settings = settings;
        this.shirtPayments = shirtPayments;
        this.charges = charges;
        this.matches = matches;
        this.players = players;
        this.news = news;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Order(0) // before the other once-only Season 2 steps, which look for the season's name
    @Transactional
    public void repairOnce() {
        if (settings.existsById(DONE)) return;
        List<Season> all = seasons.findAll(Sort.by(Sort.Direction.DESC, "archivedAt"));
        if (all.isEmpty()) return; // Season 2 not started yet: the new button does all of this itself
        Season latest = all.get(0);
        LedgerDto old = archived.all().stream().filter(a -> a.season().getId().equals(latest.getId()))
                .map(ArchivedSeasons.Archived::ledger).findFirst().orElse(null);
        if (old == null || old.matches() == null || old.matches().isEmpty()) return;
        Set<String> oldMatches = new HashSet<>();
        old.matches().forEach(m -> oldMatches.add(m.id()));
        if (matches.findAll().stream().anyMatch(m -> oldMatches.contains(m.getId()))) return; // still the archived season

        // Names: the archive is Season 1 (when it's the only one), the live season Season 2.
        if (all.size() == 1 && !"HPL - Season 1".equals(latest.getName())) latest.setName("HPL - Season 1");
        if (settings.findById("tournamentName").map(Setting::getValue).orElse("").isBlank()) {
            settings.save(new Setting("tournamentName", "HPL - Season 2"));
        }

        // Season 1's shirt orders and shirt maker payments, copied into Season 2 by the old button, leave it.
        Set<String> oldShirtPays = new HashSet<>(), oldCharges = new HashSet<>();
        if (old.shirtPayments() != null) old.shirtPayments().forEach(x -> oldShirtPays.add(x.id()));
        if (old.charges() != null) old.charges().forEach(c -> oldCharges.add(c.id()));
        shirtPayments.deleteAll(shirtPayments.findAll().stream().filter(x -> oldShirtPays.contains(x.getId())).toList());
        charges.deleteAll(charges.findAll().stream().filter(c -> oldCharges.contains(c.getId())).toList());

        // Season 2's settings, unless the admin has already set them: T20, no shirts, no Divide money, the HPL fee.
        putIfAbsent(LedgerService.BALLS_PER_OVER, "6");
        putIfAbsent(LedgerService.SHIRTS_ON, "false");
        if (putIfAbsent(LedgerService.DIVIDE_ON, "false")) players.findAll().forEach(p -> p.setDivideMoney(false));
        if (settings.findById("tournamentFee").map(Setting::getValue).orElse("").isBlank()) settings.save(new Setting("tournamentFee", "85000"));
        if (settings.findById("tournamentAdvance").map(Setting::getValue).orElse("").isBlank()) settings.save(new Setting("tournamentAdvance", "8000"));

        // Season 1's league table is in the archive; Season 2's Tournament tab waits for its own Crickslab page.
        if (putIfAbsent(LeagueFeedService.LEAGUE_URL, LeagueFeedService.NO_LEAGUE)) league.startOver();

        // News: Season 1's posts go with it; Season 2 starts with its welcome (the squad only once it's been picked,
        // that is, when it isn't simply everyone from Season 1).
        news.moveOlderToSeason(latest.getId(), latest.getArchivedAt());
        Set<String> oldSquad = new HashSet<>();
        if (old.players() != null) old.players().forEach(p -> oldSquad.add(p.id()));
        List<com.redfalcons.ledger.model.Player> squad = players.findAll(Sort.by("position"));
        boolean picked = !squad.stream().map(com.redfalcons.ledger.model.Player::getId).collect(java.util.stream.Collectors.toSet()).equals(oldSquad);
        news.welcomeSeason2Once(picked ? squad.stream().map(com.redfalcons.ledger.model.Player::getName).toList() : List.of());
        settings.save(new Setting("newsPerSeason", "true"));

        archived.changed();
        settings.save(new Setting(DONE, "true"));
    }

    /** Saves the setting unless it is already set; true when it was saved. */
    private boolean putIfAbsent(String key, String value) {
        if (settings.existsById(key)) return false;
        settings.save(new Setting(key, value));
        return true;
    }
}
