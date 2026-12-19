package com.redfalcons.ledger.service;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The parts of News drafting that don't call Claude: the brief's rules and a server without a key. */
class NewsWriterTest {

    @Test
    void needsABriefOfSensibleLength() {
        NewsWriter w = new NewsWriter("test-key", null, null, null);
        assertThatThrownBy(() -> w.draft("  ")).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("what the news is for");
        assertThatThrownBy(() -> w.draft("x".repeat(NewsWriter.MAX_BRIEF + 1))).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void givesClaudeTheTeamsOwnFacts() throws Exception {
        LeagueFeedService league = org.mockito.Mockito.mock(LeagueFeedService.class);
        var summary = new java.util.LinkedHashMap<>(ZooterFeed.summary(
                JsonMapper.builder().build().readTree(getClass().getResourceAsStream("/zooter-tournament-hpl-t20.json")), "https://zooter.live/tournaments/x"));
        summary.put("available", true);
        org.mockito.Mockito.when(league.summary()).thenReturn(summary);
        var matches = org.mockito.Mockito.mock(com.redfalcons.ledger.repo.MatchDayRepository.class);
        org.mockito.Mockito.when(matches.findAll()).thenReturn(List.of());
        var players = org.mockito.Mockito.mock(com.redfalcons.ledger.repo.PlayerRepository.class);
        org.mockito.Mockito.when(players.findAll()).thenReturn(List.of());

        String facts = new NewsWriter("k", league, matches, players).facts();
        assertThat(facts).contains("League: HPL T20")
                .contains("1. Anggler: 1 played, 1 won, 0 lost, 2 points, NRR +3.450")
                .contains("Our latest results:\n- Sat 19 Dec 2026 13:00: Rage Rovers 215/1 (20.0 ov) v Red Falcons 156/8 (20.0 ov). Rage Rovers won by 59 runs")
                .contains("Our players among the league's top run-scorers: Talha Ramzan (48 runs)");
    }

    @Test
    void saysSoWhenTheServerHasNoKey() {
        NewsWriter w = new NewsWriter("", null, null, null);
        assertThat(w.configured()).isFalse();
        assertThatThrownBy(() -> w.draft("Nets on Friday")).isInstanceOf(NewsWriter.Unavailable.class).hasMessageContaining("ANTHROPIC_API_KEY");
    }
}
