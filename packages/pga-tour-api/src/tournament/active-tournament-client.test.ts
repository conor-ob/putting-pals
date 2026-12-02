import { afterEach, expect, suite, test, vi } from "vitest";
import {
  PgaTourWebScraperActiveTournamentClient,
  parseActiveLeaderboardId,
  parseDefaultTournamentId,
} from "./active-tournament-client";

function page(nextData: unknown): string {
  return `<html><body><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(nextData)}</script></body></html>`;
}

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

suite("parseActiveLeaderboardId", () => {
  test("reads the per-tour page's leaderboardId", () => {
    const html = page({
      props: { pageProps: { leaderboardId: "R2026478", tournament: {} } },
    });
    expect(parseActiveLeaderboardId(html, "R")).toBe("R2026478");
  });

  test("ignores a leaderboardId for another tour", () => {
    const html = page({ props: { pageProps: { leaderboardId: "H2026045" } } });
    expect(parseActiveLeaderboardId(html, "R")).toBeUndefined();
  });

  test("falls back to the previous pageContext.tournaments shape", () => {
    const html = page({
      props: {
        pageProps: {
          pageContext: {
            tournaments: [
              { tourCode: "R", leaderboardId: "R2025014" },
              { tourCode: "H", leaderboardId: "H2025010" },
            ],
          },
        },
      },
    });
    expect(parseActiveLeaderboardId(html, "H")).toBe("H2025010");
  });

  test("returns undefined without __NEXT_DATA__ or with invalid JSON", () => {
    expect(parseActiveLeaderboardId("<html></html>", "R")).toBeUndefined();
    expect(
      parseActiveLeaderboardId(
        '<script id="__NEXT_DATA__">{not json</script>',
        "R",
      ),
    ).toBeUndefined();
  });
});

suite("PgaTourWebScraperActiveTournamentClient", () => {
  const client = new PgaTourWebScraperActiveTournamentClient(
    "https://www.pgatour.com",
    "https://config.test/web-config",
  );

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubFetch(routes: Record<string, () => Response>) {
    const fetchMock = vi.fn(async (url: string) => {
      const route = routes[url];
      if (!route) {
        throw new Error(`unexpected fetch ${url}`);
      }
      return route();
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  test("uses the web config when it names the tour", async () => {
    const fetchMock = stubFetch({
      "https://config.test/web-config": () => Response.json(webConfig),
    });
    expect(await client.getActiveTournamentId("dev")).toBe("H2026045");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("falls back to the tour's leaderboard page when the web config fails", async () => {
    stubFetch({
      "https://config.test/web-config": () =>
        new Response("unavailable", { status: 503 }),
      "https://www.pgatour.com/pgatour-champions/leaderboard": () =>
        new Response(
          page({ props: { pageProps: { leaderboardId: "S2026539" } } }),
        ),
    });
    expect(await client.getActiveTournamentId("snr")).toBe("S2026539");
  });

  test("falls back when the web config does not name the tour", async () => {
    stubFetch({
      "https://config.test/web-config": () => Response.json({}),
      "https://www.pgatour.com/leaderboard": () =>
        new Response(
          page({ props: { pageProps: { leaderboardId: "R2026478" } } }),
        ),
    });
    expect(await client.getActiveTournamentId("pga")).toBe("R2026478");
  });
});
