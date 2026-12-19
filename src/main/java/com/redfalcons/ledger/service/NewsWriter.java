package com.redfalcons.ledger.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.StructuredMessage;
import com.anthropic.models.messages.StructuredMessageCreateParams;
import com.anthropic.models.messages.StructuredOutputConfig;
import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import com.redfalcons.ledger.model.MatchDay;
import com.redfalcons.ledger.model.Player;
import com.redfalcons.ledger.repo.MatchDayRepository;
import com.redfalcons.ledger.repo.PlayerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Drafts a News post from the admin's brief ("what the news is for") with Claude. The post is only a draft:
 * it fills the News editor, and the admin reads, edits and posts it as usual. Claude is given the brief and
 * the team's own facts (the league table, our latest results and next fixtures, top performers, the squad),
 * so a post can mention real names and scores, and is told to leave a [placeholder] for anything it isn't
 * given rather than make it up. Needs ANTHROPIC_API_KEY on the server.
 */
@Service
public class NewsWriter {

    private static final Logger log = LoggerFactory.getLogger(NewsWriter.class);
    private static final String MODEL = "claude-opus-5-5";
    private static final Pattern US = Pattern.compile("red\\s*falcons", Pattern.CASE_INSENSITIVE);
    private static final ZoneId PAKISTAN = ZoneId.of("Asia/Karachi");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEE d MMM yyyy", Locale.ENGLISH);
    static final int MAX_BRIEF = 1000;

    private static final String SYSTEM = """
            You write news posts for the Red Falcons Cricket Club's team app. The club's players read them on \
            their phones, so posts are short and easy to read: a title of at most 80 characters, then two to \
            four short paragraphs (under 220 words in all), in plain, warm, encouraging English. The admin gives \
            you a brief saying what the post is for, and the app gives you the team's own facts.

            Use only facts from the brief and the team facts. When the post needs a detail that neither gives \
            (a date, time, venue, amount or name), write a short placeholder in square brackets, such as \
            [time] or [venue], so the admin can fill it in; never make one up. Scores, results and table \
            positions must match the team facts exactly. No hashtags; no emoji unless the brief asks for them.

            The tag is one or two words that file the post, for example Fixtures, Results, Training, Club, \
            Money, Kit or Welcome.""";

    /** The draft Claude returns: the News editor's three fields. */
    public record Draft(
            @JsonPropertyDescription("The post's title, at most 80 characters") String title,
            @JsonPropertyDescription("One or two words that file the post, e.g. Fixtures or Results") String tag,
            @JsonPropertyDescription("The post's text: two to four short paragraphs separated by blank lines") String body) {
    }

    /** Drafting can't be done right now (no key, a refusal, the API down); the message is for the admin. */
    public static final class Unavailable extends RuntimeException {
        public Unavailable(String message) {
            super(message);
        }
    }

    private final String apiKey;
    private final LeagueFeedService league;
    private final MatchDayRepository matches;
    private final PlayerRepository players;
    private volatile AnthropicClient client;

    public NewsWriter(@Value("${ANTHROPIC_API_KEY:}") String apiKey, LeagueFeedService league, MatchDayRepository matches, PlayerRepository players) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.league = league;
        this.matches = matches;
        this.players = players;
    }

    public boolean configured() {
        return !apiKey.isEmpty();
    }

    /** A draft post for {@code brief}. */
    public Draft draft(String brief) {
        String b = brief == null ? "" : brief.trim();
        if (b.isEmpty()) throw new IllegalArgumentException("Say what the news is for.");
        if (b.length() > MAX_BRIEF) throw new IllegalArgumentException("Keep the brief under " + MAX_BRIEF + " characters.");
        if (!configured()) throw new Unavailable("AI drafting isn't set up yet: the server needs an ANTHROPIC_API_KEY.");

        StructuredMessageCreateParams<Draft> params = MessageCreateParams.builder()
                .model(MODEL)
                .maxTokens(16000L)
                .system(SYSTEM)
                .outputConfig(StructuredOutputConfig.<Draft>builder().format(Draft.class, com.anthropic.core.JsonSchemaLocalValidation.YES)
                        .effort(OutputConfig.Effort.LOW).build())
                // A request the safety classifiers decline is re-run on Anthropic's recommended fallback model.
                .putAdditionalHeader("anthropic-beta", "server-side-fallback-2026-07-01")
                .putAdditionalBodyProperty("fallbacks", JsonValue.from("default"))
                .addUserMessage("<team_facts>\n" + facts() + "</team_facts>\n\n<brief>\n" + b + "\n</brief>")
                .build();
        StructuredMessage<Draft> res;
        try {
            res = client().messages().create(params);
        } catch (AnthropicServiceException e) {
            log.warn("News draft: Claude API error {} ({})", e.statusCode(), e.getMessage());
            throw new Unavailable(e.statusCode() == 429 || e.statusCode() >= 500
                    ? "The AI is busy right now. Try again in a minute."
                    : "The AI couldn't write this one (error " + e.statusCode() + ").");
        } catch (RuntimeException e) {
            log.warn("News draft failed: {}", e.getMessage());
            throw new Unavailable("Couldn't reach the AI. Try again in a minute.");
        }
        StopReason why = res.stopReason().orElse(null);
        if (StopReason.REFUSAL.equals(why)) throw new Unavailable("The AI declined this brief. Try wording it differently.");
        if (StopReason.MAX_TOKENS.equals(why)) throw new Unavailable("The draft came out too long. Try a shorter brief.");
        return res.content().stream().flatMap(c -> c.text().stream()).map(t -> t.text()).findFirst()
                .map(d -> new Draft(clip(d.title(), 120), clip(d.tag(), 30), clip(d.body(), 8000)))
                .orElseThrow(() -> new Unavailable("The AI sent back no draft. Try again."));
    }

    private AnthropicClient client() {
        if (client == null) {
            synchronized (this) {
                if (client == null) client = AnthropicOkHttpClient.builder().apiKey(apiKey).build();
            }
        }
        return client;
    }

    /** The team's own facts, as plain lines: today, the league table, our results and fixtures, leaders, the squad. */
    @SuppressWarnings("unchecked")
    String facts() {
        StringBuilder f = new StringBuilder();
        LocalDate today = LocalDate.now(PAKISTAN);
        f.append("Today: ").append(today.format(DAY)).append("\n");
        Map<String, Object> s = league.summary();
        if (Boolean.TRUE.equals(s.get("available"))) {
            f.append("League: ").append(s.get("title")).append("\n");
            List<Map<String, Object>> table = (List<Map<String, Object>>) s.getOrDefault("pointsTable", List.of());
            if (!table.isEmpty()) {
                f.append("Table (position. team: played, won, lost, points, net run rate):\n");
                int i = 0;
                for (Map<String, Object> r : table) {
                    f.append(++i).append(". ").append(r.get("team")).append(": ").append(r.get("played")).append(" played, ")
                            .append(r.get("won")).append(" won, ").append(r.get("lost")).append(" lost, ")
                            .append(r.get("points")).append(" points, NRR ").append(r.get("nrr")).append("\n");
                }
            }
            List<Map<String, Object>> ours = ((List<Map<String, Object>>) s.getOrDefault("results", List.of())).stream()
                    .filter(r -> ((List<Map<String, Object>>) r.getOrDefault("teams", List.of())).stream().anyMatch(t -> US.matcher(String.valueOf(t.get("name"))).find()))
                    .toList();
            List<Map<String, Object>> done = ours.stream().filter(r -> "Completed".equalsIgnoreCase(String.valueOf(r.get("status")))).limit(3).toList();
            if (!done.isEmpty()) {
                f.append("Our latest results:\n");
                done.forEach(r -> f.append("- ").append(when(r)).append(": ").append(score(r)).append(". ").append(r.get("result")).append("\n"));
            }
            List<Map<String, Object>> next = new ArrayList<>(ours.stream().filter(r -> "Upcoming".equalsIgnoreCase(String.valueOf(r.get("status")))
                    && String.valueOf(r.get("start")).compareTo(today.toString()) >= 0).toList());
            next.sort(Comparator.comparing(r -> String.valueOf(r.get("start"))));
            if (!next.isEmpty()) {
                f.append("Our next league fixtures:\n");
                next.stream().limit(3).forEach(r -> f.append("- ").append(when(r)).append(": ").append(teams(r))
                        .append(String.valueOf(r.get("ground")).isBlank() ? "" : " at " + r.get("ground")).append("\n"));
            }
            Map<String, Object> leaders = (Map<String, Object>) s.getOrDefault("leaders", Map.of());
            for (String[] k : new String[][] {{"batting", "runs"}, {"bowling", "wickets"}}) {
                List<Map<String, Object>> ourLeaders = ((List<Map<String, Object>>) leaders.getOrDefault(k[0], List.of())).stream()
                        .filter(l -> US.matcher(String.valueOf(l.get("team"))).find()).toList();
                if (!ourLeaders.isEmpty()) {
                    f.append("Our players among the league's top ").append("batting".equals(k[0]) ? "run-scorers" : "wicket-takers").append(": ");
                    f.append(String.join(", ", ourLeaders.stream().map(l -> l.get("name") + " (" + l.get("value") + " " + k[1] + ")").toList())).append("\n");
                }
            }
        }
        List<MatchDay> coming = matches.findAll().stream().filter(m -> !m.isTest() && !m.isFinished() && m.getDate() != null
                && m.getDate().compareTo(today.toString()) >= 0).sorted(Comparator.comparing(MatchDay::getDate)).limit(3).toList();
        if (!coming.isEmpty()) {
            f.append("Our next matches in the club's calendar:\n");
            coming.forEach(m -> f.append("- ").append(LocalDate.parse(m.getDate()).format(DAY)).append(m.getTime().isBlank() ? "" : " at " + m.getTime())
                    .append(m.getOpponent() == null || m.getOpponent().isBlank() ? "" : " v " + m.getOpponent())
                    .append(m.getVenue() == null || m.getVenue().isBlank() ? "" : ", " + m.getVenue()).append("\n"));
        }
        List<String> squad = players.findAll().stream().map(Player::getName).filter(n -> n != null && !n.isBlank()).toList();
        if (!squad.isEmpty()) f.append("Squad: ").append(String.join(", ", squad)).append("\n");
        return f.toString();
    }

    private static String when(Map<String, Object> r) {
        String start = String.valueOf(r.get("start"));
        try {
            String day = LocalDate.parse(start.substring(0, 10)).format(DAY);
            return start.length() >= 16 && !start.endsWith("T00:00") ? day + " " + start.substring(11, 16) : day;
        } catch (Exception e) {
            return "date to be confirmed";
        }
    }

    @SuppressWarnings("unchecked")
    private static String teams(Map<String, Object> r) {
        return String.join(" v ", ((List<Map<String, Object>>) r.getOrDefault("teams", List.of())).stream().map(t -> String.valueOf(t.get("name"))).toList());
    }

    @SuppressWarnings("unchecked")
    private static String score(Map<String, Object> r) {
        return String.join(" v ", ((List<Map<String, Object>>) r.getOrDefault("teams", List.of())).stream()
                .map(t -> t.get("name") + (t.get("runs") == null ? "" : " " + t.get("runs") + "/" + t.get("wickets")
                        + (String.valueOf(t.getOrDefault("overs", "")).isBlank() ? "" : " (" + t.get("overs") + " ov)"))).toList());
    }

    private static String clip(String s, int max) {
        String v = s == null ? "" : s.trim();
        return v.length() > max ? v.substring(0, max) : v;
    }
}
