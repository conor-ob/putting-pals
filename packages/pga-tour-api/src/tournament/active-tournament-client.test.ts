import { afterEach, expect, suite, test, vi } from "vitest";
import {
  PgaTourWebConfigActiveTournamentClient,
  parseDefaultTournamentId,
} from "./active-tournament-client";

const webConfig = {
  defaultTournaments: {
    R: [{ id: "R2026478", leaderboardId: "R2026478" }],
    H: [{ id: "H2026045", leaderboardId: "H2026045" }],
  },
};

suite("parseDefaultTournamentId", () => {
  test("reads the tour's default tournament", () => {
    expect(parseDefaultTournamentId(webConfig, "R")).toBe("R2026478");
    expect(parseDefaultTournamentId(webConfig, "H")).toBe("H2026045");
  });

  test("takes the first of several default tournaments", () => {
    const config = {
      defaultTournaments: { R: [{ id: "R2026480" }, { id: "R2026481" }] },
    };
    expect(parseDefaultTournamentId(config, "R")).toBe("R2026480");
  });

  test("returns undefined for a missing tour, another tour's id or a bad shape", () => {
    expect(parseDefaultTournamentId(webConfig, "S")).toBeUndefined();
    expect(
      parseDefaultTournamentId(
        { defaultTournaments: { R: [{ id: "H2026045" }] } },
        "R",
      ),
    ).toBeUndefined();
    expect(parseDefaultTournamentId(null, "R")).toBeUndefined();
    expect(parseDefaultTournamentId({}, "R")).toBeUndefined();
  });
});

suite("PgaTourWebConfigActiveTournamentClient", () => {
  const client = new PgaTourWebConfigActiveTournamentClient(
    "https://config.test/web-config",
  );

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("returns the tour's default tournament", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(webConfig)),
    );
    expect(await client.getActiveTournamentId("dev")).toBe("H2026045");
  });

  test("returns undefined when the web config fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("unavailable", { status: 503 })),
    );
    expect(await client.getActiveTournamentId("pga")).toBeUndefined();
  });
});
