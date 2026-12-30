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

  test("accepts a tournament shared with another tour", () => {
    const config = {
      defaultTournaments: {
        R: [{ id: "S2026600", leaderboardId: "S2026600" }],
        H: [{ id: "R2026088", leaderboardId: "R2026088" }],
      },
    };
    expect(parseDefaultTournamentId(config, "R")).toBe("S2026600");
    expect(parseDefaultTournamentId(config, "H")).toBe("R2026088");
  });

  test("returns undefined for a missing tour or a bad shape", () => {
    expect(parseDefaultTournamentId(webConfig, "S")).toBeUndefined();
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
