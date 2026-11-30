package com.redfalcons.ledger.service;

import com.redfalcons.ledger.model.NewsPost;
import com.redfalcons.ledger.model.Setting;
import com.redfalcons.ledger.repo.NewsPostRepository;
import com.redfalcons.ledger.repo.PlayerRepository;
import com.redfalcons.ledger.repo.SettingRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** News posts: the admin writes them, everyone reads them. */
@Service
public class NewsService {

    /** Set once the first post (the HPL rules) has been added, so deleting it later doesn't bring it back. */
    private static final String SEEDED = "newsSeeded";

    static final String RULES_TITLE = "HPL – Official Cricket Rules";
    static final String RULES_BODY = """
            Published by the HPL tournament management.
            Match format: 100 balls | 5 balls per over

            1. Match Format: Each innings consists of 100 legal balls, with 5 balls per over (20 overs).
            2. Team Squad: 12 players per team — 11 playing players and 1 substitute.
            3. Powerplay: The first 6 overs (30 legal balls) will be the Powerplay. A maximum of 2 fielders are allowed outside the 30-yard circle.
            4. Bowling Limit: Each bowler can bowl a maximum of 4 overs.
            5. Wide Ball: 1 extra run will be awarded, and the delivery must be bowled again.
            6. No-Ball: 1 extra run will be awarded, with an additional delivery. Free-hit rules apply.
            7. Batting & Fielding: Standard cricket rules will apply for scoring, boundaries, dismissals and fielding restrictions.
            8. Match Result: The team scoring the most runs wins. A Super Over may be played in case of a tie.
            9. Discipline: The umpire’s decision is final. All players must maintain discipline and sportsmanship.
            10. Final Authority: Any dispute will be decided by the HPL Tournament Committee.""";

    private final NewsPostRepository posts;
    private final SettingRepository settings;
    private final PlayerRepository players;

    public NewsService(NewsPostRepository posts, SettingRepository settings, PlayerRepository players) {
        this.players = players;
        this.posts = posts;
        this.settings = settings;
    }

    /** Adds the HPL rules as the first news post, once. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedOnce() {
        if (settings.existsById(SEEDED)) return;
        if (posts.count() == 0) {
            posts.save(new NewsPost(UUID.randomUUID().toString(), RULES_TITLE, "Rules", RULES_BODY, true, Instant.now().toString()));
        }
        settings.save(new Setting(SEEDED, "true"));
    }

    private static final String CAPTAIN_SEEDED = "newsNewCaptainSeeded";

    /** Announces Ehtisham Badar as the new captain, once (deleting the post later doesn't bring it back). */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedNewCaptainOnce() {
        if (settings.existsById(CAPTAIN_SEEDED)) return;
        NewsPost post = new NewsPost(UUID.randomUUID().toString(), CAPTAIN_TITLE, CAPTAIN_TAG, CAPTAIN_BODY,
                true, Instant.now().toString());
        players.findAll().stream().filter(p -> NameMatch.norm(p.getName()).equals("ehtisham badar")).findFirst()
                .ifPresent(p -> post.setPlayerId(p.getId()));
        posts.save(post);
        settings.save(new Setting(CAPTAIN_SEEDED, "true"));
        settings.save(new Setting(CAPTAIN_REVAMPED, "true"));
    }

    private static final String CAPTAIN_TITLE = "Ehtisham Badar – New Captain of Red Falcons";
    private static final String CAPTAIN_TAG = "New Captain";
    private static final String CAPTAIN_BODY = "Red Falcons have a new captain.\n"
            + "Ehtisham Badar is the new captain of Red Falcons, taking over the captaincy from today.\n"
            + "Congratulations, Ehtisham, and best of luck leading the team. Let's back our skipper all season!";
    private static final String CAPTAIN_REVAMPED = "newsNewCaptainRevamped";

    /** Gives the already-published captain post its final headline, tag and text, and pins it, once. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void reviseCaptainPostOnce() {
        if (settings.existsById(CAPTAIN_REVAMPED) || !settings.existsById(CAPTAIN_SEEDED)) return;
        posts.findAll().stream().filter(n -> "Ehtisham Badar is our new captain".equals(n.getTitle())).forEach(n -> {
            n.edit(CAPTAIN_TITLE, CAPTAIN_TAG, CAPTAIN_BODY, true, Instant.now().toString());
        });
        settings.save(new Setting(CAPTAIN_REVAMPED, "true"));
    }

    private static final String CAPTAIN_LINKED = "newsNewCaptainPlayerLinked";

    /** The captain post was first published without a player; link Ehtisham Badar's picture to it, once. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void linkCaptainPlayerOnce() {
        if (settings.existsById(CAPTAIN_LINKED) || !settings.existsById(CAPTAIN_SEEDED)) return;
        players.findAll().stream().filter(p -> NameMatch.norm(p.getName()).equals("ehtisham badar")).findFirst()
                .ifPresent(p -> {
                    posts.findAll().stream()
                            .filter(n -> "Ehtisham Badar is our new captain".equals(n.getTitle()) && n.getPlayerId() == null)
                            .forEach(n -> n.setPlayerId(p.getId()));
                    settings.save(new Setting(CAPTAIN_LINKED, "true"));
                });
    }

    private static final String MATCH5_SEEDED = "newsMatch5Seeded";

    /** The Match 5 summary (with Nauman Akhtar's picture) and a post celebrating the first win, once each. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedMatch5Once() {
        if (settings.existsById(MATCH5_SEEDED)) return;
        Instant now = Instant.now();
        NewsPost summary = new NewsPost(UUID.randomUUID().toString(), MATCH5_TITLE, "Match Summary", MATCH5_BODY, false, now.toString());
        players.findAll().stream().filter(p -> NameMatch.norm(p.getName()).equals("nauman akhtar")).findFirst()
                .ifPresent(p -> summary.setPlayerId(p.getId()));
        posts.save(summary);
        posts.save(new NewsPost(UUID.randomUUID().toString(), WIN_TITLE, "Victory", WIN_BODY, false, now.plusSeconds(1).toString()));
        settings.save(new Setting(MATCH5_SEEDED, "true"));
    }

    private static final String MATCH5_TITLE = "Match 5 Summary – Red Falcons beat Galacticos by 19 runs";
    private static final String MATCH5_BODY = """
            HPL League Stage, Match 13 · Sat 21 Nov · Sabzazar Cricket Stadium

            Red Falcons 167/7 (20 overs) · Galacticos 148/8 (20 overs)
            Red Falcons won by 19 runs. Player of the Match: Nauman Akhtar.

            Batting first, Nauman Akhtar set the tone with a blistering 47 off 24 balls (6 fours, 2 sixes). Roshaan Ullah Zaheer kept the scoreboard moving with 33 off 21, Umair Ayub Rana added a valuable 22 off 20, and Talha Ramzan finished strongly with 17* off 11. Adnan Younis (15 off 11) and Ehtisham Badar (10 off 7) chipped in to take us to 167.

            With the ball, Talha Ramzan (2/23) and Nauman Akhtar (2/24) did the damage, Umair Ayub Rana was superb with 4 tight overs for just 21, and Adnan Younis and Haider Ali picked up a wicket each to keep Galacticos to 148/8.

            Top performers
            • Nauman Akhtar – 47 (24), 2/24, a caught & bowled and a run out. A true all-round show.
            • Talha Ramzan – 17* (11), 2/23 and a catch.
            • Roshaan Ullah Zaheer – 33 (21) in the middle order.
            • Umair Ayub Rana – 22 (20) and 4 overs for only 21 runs.
            • Ehtisham Badar – a sharp, tidy job behind the stumps: just 1 bye conceded in 20 overs, plus a run out. Great effort with the gloves, skipper!

            Well played, Falcons! 🦅""";

    private static final String WIN_TITLE = "Our first win of the season! 🏆";
    private static final String WIN_BODY = """
            What a day for Red Falcons! We beat Galacticos by 19 runs at Sabzazar Cricket Stadium for our first win of the HPL season.

            After four tough matches, the team stuck together and it showed today: big hitting at the top, smart finishing, disciplined bowling and sharp work in the field. Every single player played their part.

            Thank you to everyone who came out and supported the team. This is just the beginning, let's keep this momentum going into the next match!

            Congratulations, Falcons! 🦅🔥""";

    /** A season has been archived: the current season's posts go with it, and the next season's News starts empty. */
    @Transactional
    public void moveToSeason(String seasonId) {
        posts.findAll().stream().filter(p -> p.getSeasonId() == null).forEach(p -> p.setSeasonId(seasonId));
    }

    /**
     * Once, for a Season 2 started before News was per season: every post from before Season 1 was archived goes
     * with Season 1; posts made since (the Season 2 welcome) stay in Season 2.
     */
    @Transactional
    public void moveOlderToSeason(String seasonId, String archivedAt) {
        posts.findAll().stream().filter(p -> p.getSeasonId() == null && p.getCreatedAt().compareTo(archivedAt) < 0)
                .forEach(p -> p.setSeasonId(seasonId));
    }

    private static final String SEASON2_WELCOMED = "newsSeason2Welcome";

    /**
     * When Season 2 starts: a pinned welcome with the league's poster, the squad that carries on, and how the
     * season's money works. Once only; deleting it later doesn't bring it back.
     */
    @Transactional
    public void welcomeSeason2Once(List<String> squad) {
        if (settings.existsById(SEASON2_WELCOMED)) return;
        String names = squad.isEmpty() ? "The squad will be announced here very soon.\n"
                : String.join("\n", squad.stream().map(n -> "• " + n).toList()) + "\n";
        NewsPost post = new NewsPost(UUID.randomUUID().toString(), SEASON2_TITLE, "Season 2", SEASON2_BODY.replace("{squad}", names),
                true, Instant.now().toString());
        post.setImage(SEASON2_POSTER);
        posts.save(post);
        settings.save(new Setting(SEASON2_WELCOMED, "true"));
    }

    static final String SEASON2_POSTER = "img/news/hpl-season-2.jpg";
    static final String SEASON2_TITLE = "Welcome to HPL Season 2, Falcons! 🦅";
    static final String SEASON2_BODY = """
            HPL Season 2 is here, and this time it's a full T20 league!

            League starts: Saturday 19 December 2026
            Format: T20, 20 overs a side, 6 balls an over
            Every Saturday: all teams play a match every week
            8 teams · 5 league matches, then the semi-final and the final
            Winning prize: PKR 40,000

            Welcome to the Season 2 squad
            A warm welcome to everyone in the Red Falcons squad for Season 2:
            {squad}
            Season 2 contribution
            • The registration fee is PKR 85,000 per team, so each player's share comes to around Rs 8,000.
            • Please pay your full Season 2 share before the league starts.
            • If you played in Season 1 and the manager owes you money back, that amount will be subtracted from your Season 2 share.
            • Once the league is over, any money left over will be returned.
            • The final Season 1 payment sheet will be shared soon.

            Season 1 showed what this team is made of. We kept turning up, kept fighting for each other, and celebrated our first win together. Season 2 is a fresh start: longer innings, more cricket, and a real shot at the title.

            Let's train hard, back each other on and off the field, and make every Saturday count. Proud to have every one of you in this squad. Let's fly higher this season, Falcons! 🦅🔥""";

    /** The current season's posts, pinned first, then newest first. */
    @Transactional(readOnly = true)
    public List<NewsPost> list() {
        return list(null);
    }

    /** One season's posts ({@code seasonId} null for the current season), pinned first, then newest first. */
    @Transactional(readOnly = true)
    public List<NewsPost> list(String seasonId) {
        return posts.findAll().stream().filter(p -> java.util.Objects.equals(p.getSeasonId(), seasonId))
                .sorted(Comparator.comparing(NewsPost::isPinned).reversed().thenComparing(NewsPost::getCreatedAt, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional
    public NewsPost create(String title, String tag, String body, boolean pinned) {
        String now = Instant.now().toString();
        return posts.save(new NewsPost(UUID.randomUUID().toString(), clean(title, 120, true), clean(tag, 30, false), clean(body, 8000, true), pinned, now));
    }

    @Transactional
    public Optional<NewsPost> pin(String id, boolean pinned) {
        return posts.findById(id).map(p -> {
            p.setPinned(pinned);
            return p;
        });
    }

    @Transactional
    public Optional<NewsPost> update(String id, String title, String tag, String body, boolean pinned) {
        return posts.findById(id).map(p -> {
            p.edit(clean(title, 120, true), clean(tag, 30, false), clean(body, 8000, true), pinned, Instant.now().toString());
            return p;
        });
    }

    @Transactional
    public boolean delete(String id) {
        if (!posts.existsById(id)) return false;
        posts.deleteById(id);
        return true;
    }

    private static String clean(String s, int max, boolean required) {
        String t = s == null ? "" : s.strip();
        if (required && t.isEmpty()) throw new IllegalArgumentException("Add a title and some text.");
        return t.length() > max ? t.substring(0, max) : t;
    }
}
