package com.redfalcons.ledger;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:newseason",
        "ledger.admin-key=test-key",
        "ledger.hpl-url=",
        "ledger.sync-from="
})
class NewSeasonTest {

    /** Season 1: the Hundred (5-ball overs), Babar and Rizwan, one finished match with Rizwan's stats and payments. */
    private static final String SEASON_1 = """
            {"players":[{"id":"p1","name":"Babar","att":{"m1":true}},
                        {"id":"p2","name":"Rizwan","phone":"03001234567","att":{"m1":true},
                         "payments":[{"id":"pay1","date":"2026-10-01","amount":"900","method":"Cash","note":""}]}],
             "trainings":[{"id":"t1","desc":"Nets"}],
             "matches":[{"id":"m1","date":"2026-10-24","opponent":"Raptors","venue":"","finished":true}],
             "stats":{"m1":{"p2":{"balls":12,"fours":3,"bowlBalls":10,"bowlRuns":14,"wickets":2}}},
             "tournament":{"name":"Hundred Premier League","fee":"65000","advance":"","payments":[],"matchCount":7},
             "settings":{"statsVisibility":"all"}}
            """;

    @LocalServerPort
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> send(String method, String path, String body, String admin) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (admin != null) b.header("X-Admin-Token", admin);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> asPlayer(String userToken, String path) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("X-User-Token", userToken).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void startingSeason2ArchivesSeason1AndKeepsOnlyTheChosenPlayers() throws Exception {
        String admin = send("POST", "/api/login", "{\"name\":\"test-key\"}", null).body().replaceAll(".*\"token\":\"([0-9a-f]+)\".*", "$1");
        assertThat(send("PUT", "/api/ledger", SEASON_1, admin).statusCode()).isEqualTo(200);
        // Season 1 had no format setting: it was the Hundred, 5 balls an over.
        assertThat(send("GET", "/api/ledger", null, admin).body()).contains("\"ballsPerOver\":5").contains("\"shirts\":true").contains("\"divide\":true");
        assertThat(send("POST", "/api/news", "{\"title\":\"Season 1 final\",\"tag\":\"\",\"body\":\"Well played\",\"pinned\":false}", admin).statusCode()).isIn(200, 201);
        PlayerLogins logins = new PlayerLogins(port, "test-key");
        String rizwan = logins.token("p2");

        String start = """
                {"archiveName":"HPL - Season 1","name":"HPL - Season 2","ballsPerOver":6,"keep":["p1"],"leagueUrl":"%s","fee":"85000","advance":"8000"}""";
        assertThat(send("POST", "/api/seasons/new", start.formatted(""), null).statusCode()).isEqualTo(403);
        // A link that isn't Crickslab's is refused, and nothing is archived or cleared.
        assertThat(send("POST", "/api/seasons/new", start.formatted("https://example.com/hpl"), admin).statusCode()).isEqualTo(400);
        assertThat(send("GET", "/api/seasons", null, admin).body()).isEqualTo("[]");
        assertThat(send("GET", "/api/ledger", null, admin).body()).contains("Rizwan").contains("\"id\":\"m1\"");

        String page = "https://crickslab.com/match-central/tournament-details/99999/hpl-season-2/abc/overview";
        HttpResponse<String> started = send("POST", "/api/seasons/new", start.formatted(page), admin);
        assertThat(started.statusCode()).isEqualTo(200);
        assertThat(started.body()).contains("\"name\":\"HPL - Season 2\"").contains("\"ballsPerOver\":6").contains("\"shirts\":false").contains("\"divide\":false").contains("\"leagueUrl\":\"" + page + "\"")
                .contains("Babar").doesNotContain("Rizwan").contains("\"matches\":[]").contains("\"stats\":{}").contains("\"trainings\":[]").contains("\"matchCount\":7")
                .contains("\"fee\":\"85000\"").contains("\"advance\":\"8000\"");
        // Season 2 starts without any of Season 1's money: no payments carried over.
        assertThat(started.body()).doesNotContain("carry-").doesNotContain("\"amount\":\"900\"");
        // Season 2's welcome: pinned, with the poster and the squad that carries on.
        String news = send("GET", "/api/news", null, null).body();
        assertThat(news).doesNotContain("Season 1 final");
        assertThat(news).contains("Welcome to HPL Season 2").contains("img/news/hpl-season-2.jpg").contains("• Babar").doesNotContain("• Rizwan")
                .contains("around Rs 8,000");

        String seasons = send("GET", "/api/seasons", null, admin).body();
        assertThat(seasons).contains("\"name\":\"HPL - Season 1\"");
        String id = seasons.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        String season1 = send("GET", "/api/seasons/" + id, null, admin).body();
        // Season 1 keeps its shirts and Divide money.
        assertThat(season1).contains("\"shirts\":true").contains("\"divide\":true");
        // The admin can switch shirts back on for Season 2.
        assertThat(send("PUT", "/api/ledger", "{\"players\":[{\"id\":\"p1\",\"name\":\"Babar\",\"att\":{}}],\"settings\":{\"shirts\":true}}", admin).statusCode()).isEqualTo(200);
        assertThat(send("GET", "/api/ledger", null, admin).body()).contains("\"shirts\":true").contains("\"divide\":false");
        // Season 1's News went with it.
        String oldNews = send("GET", "/api/news?season=" + id, null, null).body();
        assertThat(oldNews).contains("Season 1 final").doesNotContain("Welcome to HPL Season 2");
        assertThat(season1).contains("Rizwan").contains("03001234567").contains("\"ballsPerOver\":5").contains("\"id\":\"m1\"").contains("\"wickets\":2");
        assertThat(send("GET", "/api/seasons/" + id + "/league", null, admin).body()).contains("\"available\":false");

        // Rizwan isn't in Season 2's squad: a guest now, but Season 1 is still his, with his stats and own payments.
        assertThat(asPlayer(rizwan, "/api/account/me").body()).contains("\"playerId\":\"\"").contains("\"pastPlayerId\":\"p2\"");
        assertThat(asPlayer(rizwan, "/api/ledger").body()).doesNotContain("Rizwan");
        assertThat(asPlayer(rizwan, "/api/seasons").body()).contains("HPL - Season 1");
        String his = asPlayer(rizwan, "/api/seasons/" + id).body();
        assertThat(his).contains("\"wickets\":2").contains("\"amount\":\"900\"").doesNotContain("03001234567");
        // He isn't a new sign-up waiting to be linked: the admin brings him back from Past players.
        assertThat(send("GET", "/api/account/links", null, admin).body()).doesNotContain("p2");
        assertThat(send("GET", "/api/seasons/past-players", null, null).statusCode()).isEqualTo(403);
        String past = send("GET", "/api/seasons/past-players", null, admin).body();
        assertThat(past).contains("\"id\":\"p2\"").contains("\"name\":\"Rizwan\"").contains("\"seasons\":[\"HPL - Season 1\"]").doesNotContain("Babar");

        // Bringing him back (same id) links his account again; his Season 1 money stays in Season 1.
        assertThat(send("PUT", "/api/ledger", """
                {"players":[{"id":"p1","name":"Babar","att":{}},{"id":"p2","name":"Rizwan","att":{},"payments":[]}]}""", admin).statusCode()).isEqualTo(200);
        assertThat(asPlayer(rizwan, "/api/account/me").body()).contains("\"playerId\":\"p2\"");
        assertThat(asPlayer(rizwan, "/api/ledger").body()).contains("Rizwan").doesNotContain("\"amount\":\"900\"");
        assertThat(send("GET", "/api/seasons/past-players", null, admin).body()).isEqualTo("[]");

        // An account that was never in Season 1's squad sees it as a guest: names and matches, no money or stats.
        String stranger = logins.token("nobody");
        String guest = asPlayer(stranger, "/api/seasons/" + id).body();
        assertThat(guest).contains("Rizwan").contains("\"id\":\"m1\"").doesNotContain("900").contains("\"stats\":{}");

        // The admin can edit Season 1: a payment fixed there stays in Season 1 and doesn't touch Season 2.
        assertThat(send("PUT", "/api/seasons/" + id, "{\"players\":[]}", null).statusCode()).isEqualTo(403);
        String fixed = send("GET", "/api/seasons/" + id, null, admin).body().replace("\"amount\":\"900\"", "\"amount\":\"950\"");
        assertThat(send("PUT", "/api/seasons/" + id, fixed, admin).statusCode()).isEqualTo(200);
        assertThat(send("GET", "/api/seasons/" + id, null, admin).body()).contains("\"amount\":\"950\"").contains("Rizwan").contains("\"ballsPerOver\":5");
        assertThat(send("GET", "/api/ledger", null, admin).body()).doesNotContain("950");
        // A part left out keeps what Season 1 had.
        assertThat(send("PUT", "/api/seasons/" + id, "{\"players\":[{\"id\":\"p2\",\"name\":\"Rizwan\",\"att\":{}}]}", admin).statusCode()).isEqualTo(200);
        assertThat(send("GET", "/api/seasons/" + id, null, admin).body()).contains("\"id\":\"m1\"").contains("\"wickets\":2").contains("\"ballsPerOver\":5");
    }
}
