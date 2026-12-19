package com.redfalcons.ledger.service;

import tools.jackson.databind.JsonNode;

import java.net.URI;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A tournament run on Zooter Live (zooter.live/tournaments/{id}), as the Season 2 league is. Zooter's site reads
 * public JSON from its own API, and its robots.txt allows everything, so the server reads the same JSON: the
 * tournament (table, fixtures, results, top players) and, for each finished match, the match itself (both
 * innings, ball by ball totals). Both are turned into the shapes the Crickslab reader produces, so the
 * Tournament tab, the scorecards and the stats import work the same whichever site the season's page is on.
 */
final class ZooterFeed {

    /** The tournament page the admin pastes: https://zooter.live/tournaments/{uuid}. */
    static final Pattern PAGE = Pattern.compile("^https://(?:www\\.)?zooter\\.live/tournaments/([0-9a-fA-F-]{36})(?:[/?#].*)?$");
    private static final String API = "https://zooter-live-api.onrender.com/v1/";
    private static final String SITE = "https://zooter.live/";
    private static final Pattern ID = Pattern.compile("^[0-9a-fA-F-]{36}$");

    private ZooterFeed() {
    }

    /** The tournament's id when {@code url} is a Zooter tournament page, else null. */
    static String tournamentId(String url) {
        Matcher m = PAGE.matcher(url == null ? "" : url.trim());
        return m.matches() ? m.group(1).toLowerCase(Locale.ROOT) : null;
    }

    static boolean isZooter(String url) {
        return tournamentId(url) != null;
    }

    static URI tournamentApi(String id) {
        return URI.create(API + "tournaments/" + id);
    }

    /** The match's JSON, or null when {@code id} doesn't look like a Zooter match id (nothing else is ever fetched). */
    static URI matchApi(String id) {
        return id != null && ID.matcher(id).matches() ? URI.create(API + "matches/" + id) : null;
    }

    /** The league summary (title, table, fixtures and results, leaders) in the Crickslab reader's shape. */
    static Map<String, Object> summary(JsonNode t, String source) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("title", str(t.path("name"), "HPL"));
        out.put("logo", "");
        out.put("source", source);
        out.put("site", "Zooter");

        Map<String, String> names = new HashMap<>();
        t.path("teams").forEach(x -> names.put(str(x.path("id")), str(x.path("name"))));

        // Each team's form: W / L / T / N from the finished matches, oldest first.
        List<JsonNode> fixtures = new ArrayList<>();
        t.path("fixtures").forEach(fixtures::add);
        fixtures.sort(Comparator.comparing(f -> str(f.path("playedOn"), str(f.path("date"), "9999"))));
        Map<String, List<String>> form = new HashMap<>();
        for (JsonNode f : fixtures) {
            if (!"complete".equals(str(f.path("status")))) continue;
            String winner = str(f.path("winner"));
            for (String side : new String[] {"home", "away"}) {
                String team = str(f.path(side).path("team").path("id"));
                if (team.isEmpty()) continue;
                String letter = winner.isEmpty() ? (str(f.path("result")).toLowerCase(Locale.ROOT).contains("tie") ? "T" : "N")
                        : winner.equals(team) ? "W" : "L";
                form.computeIfAbsent(team, k -> new ArrayList<>()).add(letter);
            }
        }

        List<Map<String, Object>> table = new ArrayList<>();
        JsonNode league = null;
        for (JsonNode tb : t.path("tables")) if (tb.path("stageIdx").asInt(-1) == 0) { league = tb; break; }
        JsonNode rows = league != null ? league.path("rows") : t.path("table");
        for (JsonNode r : rows) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("round", "League");
            row.put("team", str(r.path("name")));
            row.put("logo", "");
            row.put("played", r.path("played").asInt());
            row.put("won", r.path("won").asInt());
            row.put("lost", r.path("lost").asInt());
            row.put("tie", r.path("tied").asInt());
            row.put("noResult", r.path("noResult").asInt());
            row.put("points", r.path("points").asInt());
            row.put("nrr", r.path("netRunRate").isNumber() ? String.format(Locale.ROOT, "%+.3f", r.path("netRunRate").asDouble()) : "");
            row.put("form", form.getOrDefault(str(r.path("team")), List.of()));
            table.add(row);
        }
        out.put("pointsTable", table);

        Set<String> live = new HashSet<>();
        t.path("live").forEach(x -> { String id = str(x.path("matchId"), str(x.path("id"))); if (!id.isEmpty()) live.add(id); });
        List<Map<String, Object>> results = new ArrayList<>();
        for (JsonNode f : t.path("fixtures")) {
            String status = str(f.path("status"));
            String matchId = str(f.path("matchId"));
            boolean isLive = !matchId.isEmpty() && (live.contains(matchId) || status.equals("live") || status.equals("in_progress"));
            boolean calledOff = !f.path("calledOff").isNull() && !f.path("calledOff").isMissingNode();
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", str(f.path("id"))); // the fixture's id: it stays the same once the match starts
            r.put("matchId", matchId);
            r.put("title", title(f));
            r.put("status", status.equals("complete") ? "Completed" : calledOff ? "Called off" : isLive ? "Live" : "Upcoming");
            r.put("live", isLive && !status.equals("complete"));
            String date = str(f.path("playedOn"), str(f.path("date")));
            String time = str(f.path("time"));
            r.put("start", date.isEmpty() ? "" : date + "T" + (time.isEmpty() ? "00:00" : time));
            r.put("ground", str(f.path("ground")));
            List<Map<String, Object>> teams = new ArrayList<>();
            for (String side : new String[] {"home", "away"}) teams.add(side(f, side, names));
            r.put("teams", teams);
            r.put("result", str(f.path("result")));
            JsonNode potm = f.path("potm");
            r.put("playerOfMatch", potm.isString() ? potm.asString() : str(potm.path("name")));
            r.put("summaryUrl", matchId.isEmpty() ? "" : SITE + "matches/" + matchId);
            results.add(r);
        }
        results.sort(Comparator.comparing((Map<String, Object> r) -> String.valueOf(r.get("start"))).reversed());
        out.put("results", results);

        Map<String, Object> leaders = new LinkedHashMap<>();
        leaders.put("batting", leaders(t.path("leaders").path("runs"), "runs", "Runs"));
        leaders.put("bowling", leaders(t.path("leaders").path("wickets"), "wickets", "Wickets"));
        leaders.put("fielding", List.of());
        out.put("leaders", leaders);
        return out;
    }

    /** "League · Round 5", or the knockout round's own name ("Final"). */
    private static String title(JsonNode f) {
        String stage = str(f.path("stageName"), "League");
        String named = str(f.path("roundName"), str(f.path("code")));
        if (!named.isEmpty()) return named;
        return f.path("stageIdx").asInt() == 0 && f.path("round").isNumber() ? stage + " · Round " + f.path("round").asInt() : stage;
    }

    private static Map<String, Object> side(JsonNode f, String side, Map<String, String> names) {
        JsonNode team = f.path(side).path("team");
        String id = str(team.path("id"));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", str(team.path("name"), names.getOrDefault(id, str(f.path(side).path("label"), "To be decided"))));
        m.put("logo", "");
        JsonNode score = null;
        for (JsonNode s : f.path("scores")) if (str(s.path("teamId")).equals(id)) { score = s; break; }
        m.put("runs", score == null ? null : score.path("runs").asInt());
        m.put("wickets", score == null ? null : score.path("wickets").asInt());
        m.put("overs", score == null ? "" : overs(score.path("balls").asInt(), 6));
        return m;
    }

    private static List<Map<String, Object>> leaders(JsonNode list, String field, String label) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (JsonNode p : list) {
            if (out.size() == 5) break;
            if (p.path(field).asInt() <= 0) continue;
            Map<String, Object> l = new LinkedHashMap<>();
            l.put("name", str(p.path("name")));
            l.put("team", str(p.path("team")));
            l.put("value", String.valueOf(p.path(field).asInt()));
            l.put("label", label);
            out.add(l);
        }
        return out;
    }

    /**
     * A finished match's full scorecard in the Crickslab reader's shape: per innings the batting (with how each
     * was out, as "c Ali b Hamza"), extras, total, fall of wickets, did not bat and the bowling.
     */
    static Map<String, Object> scorecard(JsonNode m) {
        int perOver = m.path("setup").path("rules").path("ballsPerOver").asInt(6);
        Map<String, String> player = new HashMap<>(), teamName = new HashMap<>();
        Map<String, List<String>> squad = new HashMap<>();
        for (JsonNode team : m.path("setup").path("teams")) {
            String tid = str(team.path("id"));
            teamName.put(tid, str(team.path("name")));
            List<String> ids = new ArrayList<>();
            for (JsonNode p : team.path("players")) {
                player.put(str(p.path("id")), str(p.path("name")));
                ids.add(str(p.path("id")));
            }
            squad.put(tid, ids);
        }
        List<Map<String, Object>> innings = new ArrayList<>();
        for (JsonNode in : m.path("state").path("innings")) {
            if (in.path("superOver").asBoolean(false)) continue;
            Map<String, Object> o = new LinkedHashMap<>();
            int order = in.path("number").asInt(innings.size() + 1);
            String batting = str(in.path("battingTeam")), bowling = str(in.path("bowlingTeam"));
            o.put("order", order);
            o.put("title", order + (order == 1 ? "st" : order == 2 ? "nd" : order == 3 ? "rd" : "th") + " innings");
            o.put("team", teamName.getOrDefault(batting, ""));
            o.put("logo", "");
            int runs = in.path("runs").asInt(), balls = in.path("legalBalls").asInt();
            o.put("runs", runs);
            o.put("wickets", in.path("wickets").asInt());
            o.put("overs", overs(balls, perOver));
            o.put("runRate", balls > 0 ? String.format(Locale.ROOT, "%.2f", runs * (double) perOver / balls) : "");
            JsonNode ex = in.path("extras");
            int w = ex.path("wide").asInt(), nb = ex.path("noBall").asInt(), b = ex.path("bye").asInt(), lb = ex.path("legBye").asInt(), pen = ex.path("penalty").asInt();
            o.put("extras", w + nb + b + lb + pen);
            List<String> detail = new ArrayList<>();
            if (b > 0) detail.add("b " + b);
            if (lb > 0) detail.add("lb " + lb);
            if (w > 0) detail.add("w " + w);
            if (nb > 0) detail.add("nb " + nb);
            if (pen > 0) detail.add("p " + pen);
            o.put("extrasDetail", String.join(", ", detail));

            List<Map<String, Object>> bat = new ArrayList<>();
            Set<String> batted = new HashSet<>();
            List<JsonNode> batters = new ArrayList<>();
            in.path("batters").forEach(batters::add);
            batters.sort(Comparator.comparingInt(x -> x.path("order").asInt(99)));
            for (JsonNode x : batters) {
                String id = str(x.path("player"));
                batted.add(id);
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("name", player.getOrDefault(id, "Unknown"));
                String how = how(x, player);
                r.put("how", how);
                r.put("out", x.path("out").isObject());
                int br = x.path("runs").asInt(), bb = x.path("balls").asInt();
                r.put("runs", br);
                r.put("balls", bb);
                r.put("fours", x.path("fours").asInt());
                r.put("sixes", x.path("sixes").asInt());
                r.put("sr", bb > 0 ? String.format(Locale.ROOT, "%.2f", br * 100.0 / bb) : "");
                bat.add(r);
            }
            o.put("batting", bat);

            List<Map<String, Object>> bowl = new ArrayList<>();
            for (JsonNode x : in.path("bowlers")) {
                Map<String, Object> r = new LinkedHashMap<>();
                int lb2 = x.path("legalBalls").asInt(), rc = x.path("runs").asInt();
                r.put("name", player.getOrDefault(str(x.path("player")), "Unknown"));
                r.put("overs", overs(lb2, perOver));
                r.put("maidens", x.path("maidens").asInt());
                r.put("runs", rc);
                r.put("wickets", x.path("wickets").asInt());
                r.put("econ", lb2 > 0 ? String.format(Locale.ROOT, "%.2f", rc * (double) perOver / lb2) : "");
                r.put("wides", x.path("wides").asInt());
                r.put("noBalls", x.path("noBalls").asInt());
                bowl.add(r);
            }
            o.put("bowling", bowl);
            o.put("bowlingTeam", teamName.getOrDefault(bowling, ""));

            List<String> fow = new ArrayList<>();
            for (JsonNode f : in.path("fallOfWickets")) {
                fow.add(f.path("wicket").asInt() + "-" + f.path("runs").asInt() + " (" + player.getOrDefault(str(f.path("player")), "?") + ", " + str(f.path("over")) + " Ov)");
            }
            o.put("fallOfWickets", fow);
            List<String> dnb = new ArrayList<>();
            for (String id : squad.getOrDefault(batting, List.of())) if (!batted.contains(id)) dnb.add(player.getOrDefault(id, ""));
            o.put("didNotBat", dnb);
            innings.add(o);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("available", true);
        out.put("innings", innings);
        out.put("complete", "complete".equals(str(m.path("state").path("status"))));
        return out;
    }

    /** How a batter was out, written the way scorecards write it ("c Ali b Hamza", "run out (Ali)", "not out"). */
    static String how(JsonNode batter, Map<String, String> player) {
        JsonNode out = batter.path("out");
        if (!out.isObject()) return batter.path("retired").asBoolean(false) ? "retired" : "not out";
        String kind = str(out.path("kind")).toLowerCase(Locale.ROOT).replace('_', ' ');
        String bowler = player.getOrDefault(str(out.path("bowler")), "");
        String fielder = out.path("fielders").isArray() && !out.path("fielders").isEmpty() ? player.getOrDefault(str(out.path("fielders").path(0)), "") : "";
        String by = bowler.isEmpty() ? "" : " b " + bowler;
        return switch (kind) {
            case "bowled" -> "b " + bowler;
            case "caught and bowled" -> "c & b " + bowler;
            case "caught" -> fielder.isEmpty() ? "c" + by : "c " + fielder + by;
            case "lbw" -> "lbw" + by;
            case "stumped" -> "st " + fielder + by;
            case "run out" -> fielder.isEmpty() ? "run out" : "run out (" + fielder + ")";
            case "hit wicket" -> "hit wicket" + by;
            default -> kind.isEmpty() ? "out" : kind + by;
        };
    }

    /** Legal balls as overs ("17.3", "20.0"), as Crickslab writes them. */
    static String overs(int balls, int perOver) {
        if (perOver <= 0) perOver = 6;
        return balls / perOver + "." + balls % perOver;
    }

    private static String str(JsonNode n) {
        return str(n, "");
    }

    private static String str(JsonNode n, String dflt) {
        if (n == null || n.isMissingNode() || n.isNull()) return dflt;
        String s = n.isString() ? n.asString() : n.toString();
        return s == null || s.isBlank() ? dflt : s.trim();
    }
}
