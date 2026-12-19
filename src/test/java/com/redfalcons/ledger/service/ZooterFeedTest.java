package com.redfalcons.ledger.service;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Reads a real Zooter tournament (HPL T20, Season 2, after the first two matches on 19 Dec 2026) and one of its matches. */
class ZooterFeedTest {

    private static final String PAGE = "https://zooter.live/tournaments/01a289f6-d1ea-7f23-a69f-3571db53dc35";

    private JsonNode read(String file) throws Exception {
        return JsonMapper.builder().build().readTree(getClass().getResourceAsStream("/" + file));
    }

    @Test
    void knowsAZooterTournamentPage() {
        assertThat(ZooterFeed.tournamentId(PAGE)).isEqualTo("01a289f6-d1ea-7f23-a69f-3571db53dc35");
        assertThat(ZooterFeed.tournamentId(PAGE + "?tab=table")).isEqualTo("01a289f6-d1ea-7f23-a69f-3571db53dc35");
        assertThat(ZooterFeed.isZooter("https://crickslab.com/match-central/tournament-details/x")).isFalse();
        assertThat(ZooterFeed.isZooter("https://zooter.live.evil.com/tournaments/01a289f6-d1ea-7f23-a69f-3571db53dc35")).isFalse();
        assertThat(ZooterFeed.matchApi("../../admin")).isNull();
        assertThat(LedgerService.checkLeagueUrl(" " + PAGE + " ")).isEqualTo(PAGE);
        // A stored scorecard's row id fits its 20-character column; Crickslab's ids keep their old rows
        assertThat(TournamentScorecards.key("01a289fe-b9bb-7a36-ab64-0d104f324af3")).hasSize(20)
                .isNotEqualTo(TournamentScorecards.key("01a289fe-b9d1-7139-8715-cbc6c090183b"));
        assertThat(TournamentScorecards.key("137639")).isEqualTo("sc-137639");
    }

    @Test
    @SuppressWarnings("unchecked")
    void readsTheTableResultsAndLeaders() throws Exception {
        Map<String, Object> s = ZooterFeed.summary(read("zooter-tournament-hpl-t20.json"), PAGE);
        assertThat(s).containsEntry("title", "HPL T20").containsEntry("source", PAGE);

        List<Map<String, Object>> table = (List<Map<String, Object>>) s.get("pointsTable");
        assertThat(table).hasSize(6);
        assertThat(table.get(0)).containsEntry("team", "Anggler").containsEntry("played", 1).containsEntry("won", 1)
                .containsEntry("points", 2).containsEntry("nrr", "+3.450").containsEntry("form", List.of("W")).containsEntry("round", "League");
        Map<String, Object> us = table.stream().filter(r -> r.get("team").equals("Red Falcons")).findFirst().orElseThrow();
        assertThat(us).containsEntry("played", 1).containsEntry("lost", 1).containsEntry("points", 0).containsEntry("form", List.of("L"));

        List<Map<String, Object>> results = (List<Map<String, Object>>) s.get("results");
        assertThat(results).hasSize(17);
        Map<String, Object> ours = results.stream().filter(r -> "01a289fe-b9bb-7a36-ab64-0d104f324af3".equals(r.get("id"))).findFirst().orElseThrow();
        assertThat(ours).containsEntry("status", "Completed").containsEntry("result", "Rage Rovers won by 59 runs")
                .containsEntry("start", "2026-12-19T13:00").containsEntry("ground", "PU Ground 4").containsEntry("live", false)
                .containsEntry("matchId", "01a28d50-970f-73aa-8064-8af77d9a9f4a")
                .containsEntry("summaryUrl", "https://zooter.live/matches/01a28d50-970f-73aa-8064-8af77d9a9f4a");
        List<Map<String, Object>> teams = (List<Map<String, Object>>) ours.get("teams");
        assertThat(teams.get(0)).containsEntry("name", "Rage Rovers").containsEntry("runs", 215).containsEntry("wickets", 1).containsEntry("overs", "20.0");
        assertThat(teams.get(1)).containsEntry("name", "Red Falcons").containsEntry("runs", 156).containsEntry("wickets", 8);
        assertThat(results.stream().filter(r -> "Upcoming".equals(r.get("status")))).hasSize(15);

        Map<String, Object> leaders = (Map<String, Object>) s.get("leaders");
        List<Map<String, Object>> runs = (List<Map<String, Object>>) leaders.get("batting");
        assertThat(runs).hasSize(5);
        assertThat(runs.get(0)).containsEntry("name", "Abdul Ahad").containsEntry("value", "112").containsEntry("team", "Rage Rovers");
        assertThat((List<?>) leaders.get("bowling")).isNotEmpty();
    }

    @Test
    @SuppressWarnings("unchecked")
    void readsBothInningsOfAMatch() throws Exception {
        Map<String, Object> card = ZooterFeed.scorecard(read("zooter-match-rage-rovers.json"));
        assertThat(card).containsEntry("available", true).containsEntry("complete", true);
        List<Map<String, Object>> innings = (List<Map<String, Object>>) card.get("innings");
        assertThat(innings).hasSize(2);

        Map<String, Object> first = innings.get(0);
        assertThat(first).containsEntry("team", "Rage Rovers").containsEntry("runs", 215).containsEntry("wickets", 1)
                .containsEntry("overs", "20.0").containsEntry("extras", 20).containsEntry("extrasDetail", "w 19, nb 1").containsEntry("bowlingTeam", "Red Falcons");
        List<Map<String, Object>> bat = (List<Map<String, Object>>) first.get("batting");
        assertThat(bat.get(0)).containsEntry("name", "Umair Khan").containsEntry("how", "b Haider Ali").containsEntry("out", true).containsEntry("runs", 18);
        assertThat(bat.get(2)).containsEntry("name", "Abdul Ahad").containsEntry("how", "not out").containsEntry("out", false).containsEntry("runs", 112);
        assertThat(bat.stream().mapToInt(b -> (int) b.get("runs")).sum() + 20).isEqualTo(215);
        List<Map<String, Object>> bowl = (List<Map<String, Object>>) first.get("bowling");
        assertThat(bowl.get(0)).containsEntry("name", "Haider Ali").containsEntry("overs", "4.0").containsEntry("runs", 46).containsEntry("wickets", 1).containsEntry("wides", 6);
        assertThat((List<String>) first.get("fallOfWickets")).first().asString().startsWith("1-35 (").endsWith(", 4.2 Ov)");
        assertThat((List<String>) first.get("didNotBat")).isNotEmpty();

        Map<String, Object> second = innings.get(1);
        assertThat(second).containsEntry("team", "Red Falcons").containsEntry("runs", 156).containsEntry("wickets", 8);
        List<Map<String, Object>> ourBat = (List<Map<String, Object>>) second.get("batting");
        assertThat(ourBat.get(0)).containsEntry("name", "Nauman Akhtar").containsEntry("how", "b Junaid Khalid");
        assertThat(ourBat.get(2)).containsEntry("name", "Umair Ayub Rana").containsEntry("how", "c & b Muhammad Wazzah Iftikhar");
        assertThat(ourBat.stream().mapToInt(b -> (int) b.get("runs")).sum() + 5).isEqualTo(156);
        // The stats import's dismissal reader understands the text
        assertThat(ScorecardImporter.dismissal("c & b Muhammad Wazzah Iftikhar")).containsExactly("caught", "Muhammad Wazzah Iftikhar", "Muhammad Wazzah Iftikhar");
    }
}
