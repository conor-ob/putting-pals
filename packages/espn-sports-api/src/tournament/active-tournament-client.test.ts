import { fromPartial } from "@total-typescript/shoehorn";
import { expect, suite, test } from "vitest";
import { MockEspnSportsApi } from "../api/espn-sports-api.mock";
import type { ApiLeaderboard } from "../leaderboard/domain/types";
import { EspnSportsApiActiveTournamentClient } from "./active-tournament-client";

function leaderboardWithCompetitors(id: string): ApiLeaderboard {
  return fromPartial({
    events: [
      { id, competitions: [{ id, competitors: [{ id: "competitor" }] }] },
    ],
  });
}

const played = {
  status: "post" as const,
  fullStatus: { type: { name: "STATUS_FINAL" } },
};
const scheduled = {
  status: "pre" as const,
  fullStatus: { type: { name: "STATUS_SCHEDULED" } },
};

suite("EspnSportsApiActiveTournamentClient", () => {
  test("returns event id when leaderboard has an event with competitors", async () => {
    const espnSportsApi = new MockEspnSportsApi({
      leaderboards: new Map([
        [
          "eur",
          fromPartial({
            events: [
              fromPartial({
                id: "event-with-competitors",
                competitions: [
                  fromPartial({
                    competitors: [
                      fromPartial({
                        id: "competitor",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      ]),
    });

    const client = new EspnSportsApiActiveTournamentClient(espnSportsApi);

    const result = await client.getActiveTournamentId("eur");

    expect(result).toBe("event-with-competitors");
  });

  test("returns previous event id when leaderboard has no event with competitors", async () => {
    const espnSportsApi = new MockEspnSportsApi({
      leaderboards: new Map([
        [
          "eur",
          fromPartial({
            events: [
              fromPartial({
                id: "current-event",
                season: fromPartial({ year: 2026 }),
                competitions: [
                  fromPartial({
                    id: "competition-with-no-competitors",
                  }),
                ],
              }),
            ],
          }),
        ],
        ["eur:previous-event", leaderboardWithCompetitors("previous-event")],
      ]),
      schedules: new Map([
        [
          "eur:2026",
          fromPartial({
            seasons: [
              fromPartial({
                events: [
                  fromPartial({
                    id: "previous-event",
                    startDate: "2026-02-05",
                    status: "post",
                    fullStatus: {
                      type: {
                        name: "STATUS_FINAL",
                      },
                    },
                  }),
                  fromPartial({
                    id: "current-event",
                    startDate: "2026-02-12",
                    fullStatus: {
                      type: {
                        name: "STATUS_CANCELED",
                      },
                    },
                  }),
                  fromPartial({
                    id: "next-event",
                    startDate: "2026-02-19",
                    fullStatus: {
                      type: {
                        name: "STATUS_SCHEDULED",
                      },
                    },
                  }),
                ],
              }),
            ],
          }),
        ],
      ]),
    });

    const client = new EspnSportsApiActiveTournamentClient(espnSportsApi);

    const result = await client.getActiveTournamentId("eur");

    expect(result).toBe("previous-event");
  });

  test("returns last event of previous season when current event has no competitors", async () => {
    const espnSportsApi = new MockEspnSportsApi({
      leaderboards: new Map([
        [
          "eur",
          fromPartial({
            events: [
              fromPartial({
                id: "current-event",
                season: fromPartial({ year: 2026 }),
                competitions: [
                  fromPartial({
                    id: "competition-with-no-competitors",
                  }),
                ],
              }),
            ],
          }),
        ],
        [
          "eur:previous-season-event",
          leaderboardWithCompetitors("previous-season-event"),
        ],
      ]),
      schedules: new Map([
        [
          "eur:2026",
          fromPartial({
            seasons: [
              fromPartial({
                year: 2026,
                events: [
                  fromPartial({ id: "current-event", startDate: "2026-01-15" }),
                  fromPartial({ id: "next-event", startDate: "2026-01-22" }),
                ],
              }),
              fromPartial({
                year: 2025,
              }),
            ],
          }),
        ],
        [
          "eur:2025",
          fromPartial({
            seasons: [
              fromPartial({
                year: 2025,
                events: [
                  fromPartial({
                    id: "previous-season-other-event",
                    startDate: "2025-11-05",
                    ...played,
                  }),
                  fromPartial({
                    id: "previous-season-event",
                    startDate: "2025-11-12",
                    ...played,
                  }),
                ],
              }),
            ],
          }),
        ],
      ]),
    });

    const client = new EspnSportsApiActiveTournamentClient(espnSportsApi);

    const result = await client.getActiveTournamentId("eur");

    expect(result).toBe("previous-season-event");
  });

  test("skips events that are unplayed or have no stroke play leaderboard", async () => {
    const espnSportsApi = new MockEspnSportsApi({
      leaderboards: new Map([
        [
          "eur",
          fromPartial({
            events: [{ id: "current-event", season: { year: 2027 } }],
          }),
        ],
        ["eur:stroke-play", leaderboardWithCompetitors("stroke-play")],
        [
          "eur:played-team-cup",
          fromPartial({
            events: [{ id: "played-team-cup", competitions: [] }],
          }),
        ],
      ]),
      schedules: new Map([
        [
          "eur:2027",
          fromPartial({
            seasons: [
              {
                year: 2027,
                events: [
                  { id: "stroke-play", startDate: "2026-12-10", ...played },
                  { id: "played-team-cup", startDate: "2027-01-08", ...played },
                  {
                    id: "next-team-cup",
                    startDate: "2027-01-15",
                    ...scheduled,
                  },
                  {
                    id: "current-event",
                    startDate: "2027-01-21",
                    ...scheduled,
                  },
                ],
              },
            ],
          }),
        ],
      ]),
    });

    const client = new EspnSportsApiActiveTournamentClient(espnSportsApi);

    expect(await client.getActiveTournamentId("eur")).toBe("stroke-play");
  });
});
