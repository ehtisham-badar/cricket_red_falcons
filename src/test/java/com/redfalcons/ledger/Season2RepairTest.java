package com.redfalcons.ledger;

import com.redfalcons.ledger.repo.SettingRepository;
import com.redfalcons.ledger.service.Season2Repair;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

/** Season 2 started with the old "New series" button: the repair puts it right once. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:season2repair",
        "ledger.admin-key=test-key",
        "ledger.hpl-url=",
        "ledger.sync-from="
})
class Season2RepairTest {

    @LocalServerPort
    int port;
    @Autowired
    Season2Repair repair;
    @Autowired
    SettingRepository settings;

    private final HttpClient http = HttpClient.newHttpClient();

    private String send(String method, String path, String body, String admin) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (admin != null) b.header("X-Admin-Token", admin);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString()).body();
    }

    @Test
    void putsRightASeason2StartedWithTheOldButton() throws Exception {
        String admin = send("POST", "/api/login", "{\"name\":\"test-key\"}", null).replaceAll(".*\"token\":\"([0-9a-f]+)\".*", "$1");
        // Season 1, with a shirt order, a shirt maker payment and a News post.
        send("PUT", "/api/ledger", """
                {"players":[{"id":"p1","name":"Babar","att":{"m1":true},"divide":true}],
                 "matches":[{"id":"m1","date":"2026-10-24","opponent":"Raptors","venue":"","finished":true}],
                 "charges":[{"id":"c1","title":"Shirt","amount":"2500","players":["p1"],"received":[]}],
                 "shirtPayments":[{"id":"s1","date":"2026-11-01","amount":"11500","method":"Cash","note":""}],
                 "tournament":{"name":"Hundred Premier League","fee":"65000","advance":"","payments":[],"matchCount":5}}""", admin);
        send("POST", "/api/news", "{\"title\":\"Season 1 final\",\"tag\":\"\",\"body\":\"Well played\",\"pinned\":false}", admin);
        // The old button: archive, then clear matches, payments and the name, but keep the orders and shirt money.
        send("POST", "/api/seasons", "{\"name\":\"Hundred Premier League · Nov 2026\"}", admin);
        send("PUT", "/api/ledger", """
                {"players":[{"id":"p1","name":"Babar","att":{},"divide":true}],"matches":[],
                 "charges":[{"id":"c1","title":"Shirt","amount":"2500","players":["p1"],"received":[]}],
                 "shirtPayments":[{"id":"s1","date":"2026-11-01","amount":"11500","method":"Cash","note":""}],
                 "tournament":{"name":"","fee":"","advance":"","payments":[],"matchCount":5}}""", admin);
        Thread.sleep(5); // the welcome comes after the archive

        repair.repairOnce();

        String live = send("GET", "/api/ledger", null, admin);
        assertThat(live).contains("\"name\":\"HPL - Season 2\"").contains("\"shirtPayments\":[]").contains("\"charges\":[]")
                .contains("\"ballsPerOver\":6").contains("\"shirts\":false").contains("\"divide\":false").contains("\"fee\":\"85000\"")
                .contains("\"advance\":\"8000\"").doesNotContain("\"divide\":true");
        assertThat(send("GET", "/api/seasons", null, admin)).contains("\"name\":\"HPL - Season 1\"");
        String news = send("GET", "/api/news", null, null);
        assertThat(news).contains("Welcome to HPL Season 2").doesNotContain("Season 1 final").contains("The squad will be announced");
        String id = send("GET", "/api/seasons", null, admin).replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        assertThat(send("GET", "/api/news?season=" + id, null, null)).contains("Season 1 final");
        // Season 1 keeps its own shirt money and orders.
        assertThat(send("GET", "/api/seasons/" + id, null, admin)).contains("\"amount\":\"11500\"").contains("\"id\":\"c1\"");
        assertThat(settings.existsById("season2Repaired")).isTrue();
    }
}
