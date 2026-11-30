package com.redfalcons.ledger.service;

import com.redfalcons.ledger.model.Season;
import com.redfalcons.ledger.repo.SeasonRepository;
import com.redfalcons.ledger.web.LedgerDto;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * The players and matches of archived seasons. Their photos, votes, predictions and notes belong to those
 * seasons, so the live ledger's clean-up (which removes them for players and matches that are gone) leaves
 * them alone. Read once and kept until a season is archived or deleted.
 */
@Component
public class ArchivedSeasons {

    /** An archived season's ledger, oldest first. */
    public record Archived(Season season, LedgerDto ledger) {
    }

    private final SeasonRepository seasons;
    private final ObjectMapper json;
    private volatile List<Archived> cached;

    public ArchivedSeasons(SeasonRepository seasons, ObjectMapper json) {
        this.seasons = seasons;
        this.json = json;
    }

    /** Every archived season with its ledger, oldest first. */
    public List<Archived> all() {
        List<Archived> list = cached;
        if (list == null) {
            List<Archived> out = new ArrayList<>();
            for (Season s : seasons.findAll(Sort.by("archivedAt"))) {
                try {
                    out.add(new Archived(s, json.readValue(s.getData(), LedgerDto.class)));
                } catch (Exception e) {
                    // an unreadable season protects nothing, but doesn't stop the others
                }
            }
            cached = list = List.copyOf(out);
        }
        return list;
    }

    /** Call after a season is archived or deleted. */
    public void changed() {
        cached = null;
    }

    public Set<String> playerIds() {
        Set<String> out = new HashSet<>();
        all().forEach(a -> { if (a.ledger().players() != null) a.ledger().players().forEach(p -> out.add(p.id())); });
        return out;
    }

    public Set<String> matchIds() {
        Set<String> out = new HashSet<>();
        all().forEach(a -> { if (a.ledger().matches() != null) a.ledger().matches().forEach(m -> out.add(m.id())); });
        return out;
    }
}
