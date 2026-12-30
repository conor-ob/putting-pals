import { fromPartial } from "@total-typescript/shoehorn";
import { expect, suite, test } from "vitest";
import { MockEspnSportsApi } from "../api/espn-sports-api.mock";
import { EspnSportsApiTournamentClient } from "./tournament-client";

async function getTournament(locations?: string[]) {
  const client = new EspnSportsApiTournamentClient(
    new MockEspnSportsApi({
      leaderboards: new Map([
        [
          "eur:1",
          fromPartial({
            events: [
              {
                season: { year: 2026 },
                tournament: { numberOfRounds: 4 },
                competitions: [
                  {
                    id: "1",
                    status: { period: 4, type: { name: "STATUS_FINAL" } },
                  },
                ],
              },
            ],
          }),
        ],
      ]),
      schedules: new Map([
        [
          "eur:2026",
          fromPartial({
            seasons: [
              {
                events: [
                  {
                    id: "1",
                    label: "Tournament",
                    startDate: "2026-02-05T08:00Z",
                    endDate: "2026-02-08T08:00Z",
                    status: "post",
                    locations,
                  },
                ],
              },
            ],
          }),
        ],
      ]),
    }),
  );

  return client.getTournament("eur", "1");
}

suite("EspnSportsApiTournamentClient", () => {
  test.each([
    ["country", "Emirates Golf Club - Dubai, United Arab Emirates", "ae"],
    [
      "country whose IOC code is another country's ISO code",
      "Royal Golf Club - Riffa, Bahrain",
      "bh",
    ],
    ["subdivision", "Wentworth Club - Virginia Water, England", "gb-eng"],
    ["US state", "The Cardinal at Saint John's - Plymouth, MI", "us"],
  ])("uses the host flag as the logo for a %s", async (_, location, flag) => {
    const tournament = await getTournament([location]);
    expect(tournament.images.logo).toBe(
      `https://cdn.jsdelivr.net/gh/HatScripts/circle-flags@2.9.0/flags/${flag}.svg`,
    );
  });

  test("uses the placeholder flag when the location is unknown", async () => {
    const tournament = await getTournament();
    expect(tournament.images.logo).toBe(
      "https://cdn.jsdelivr.net/gh/HatScripts/circle-flags@2.9.0/flags/xx.svg",
    );
  });

  test.each([
    [
      "Crans-sur-Sierre Golf Club - Crans Montana, Switzerland",
      "Crans Montana • Switzerland",
    ],
    ["Golf de Saint-Nom-La-Bretèche - Paris, France", "Paris • France"],
    [
      "Golfclub Kitzbühel-Schwarzsee-Reith - Kitzbuhel, Austria",
      "Kitzbuhel • Austria",
    ],
    ["Wentworth Club - Virginia Water, England", "Virginia Water • England"],
  ])("locates the Tournament at %s", async (venue, displayLocation) => {
    const tournament = await getTournament([venue]);
    expect(tournament.location.displayLocation).toBe(displayLocation);
  });

  test("has a TBD location when there is no venue", async () => {
    const tournament = await getTournament();
    expect(tournament.location).toEqual({
      __typename: "Country",
      city: "TBD",
      country: "TBD",
      countryCode: "TBD",
      displayLocation: "TBD",
    });
  });
});
