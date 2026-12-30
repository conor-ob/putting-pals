import { fromPartial } from "@total-typescript/shoehorn";
import { expect, suite, test } from "vitest";
import { MockEspnSportsApi } from "../api/espn-sports-api.mock";
import { EspnSportsApiScheduleClient } from "./schedule-client";

async function getScheduledTournament(locations?: string[]) {
  const client = new EspnSportsApiScheduleClient(
    new MockEspnSportsApi({
      schedules: new Map([
        [
          "eur:2026",
          fromPartial({
            seasons: [
              {
                year: 2026,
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

  const schedule = await client.getSchedule("eur", "2026");
  return schedule.completed[0];
}

suite("EspnSportsApiScheduleClient", () => {
  test.each([
    [
      "Crans-sur-Sierre Golf Club",
      "Crans Montana, Switzerland",
      "Crans Montana • Switzerland",
    ],
    ["Golf de Saint-Nom-La-Bretèche", "Paris, France", "Paris • France"],
    [
      "Golfclub Kitzbühel-Schwarzsee-Reith",
      "Kitzbuhel, Austria",
      "Kitzbuhel • Austria",
    ],
    [
      "Emirates Golf Club - Majlis Course",
      "Dubai, United Arab Emirates",
      "Dubai • United Arab Emirates",
    ],
    ["Wentworth Club", "Virginia Water, England", "Virginia Water • England"],
  ])(
    "reads the course and location of %s",
    async (courseName, place, displayLocation) => {
      const tournament = await getScheduledTournament([
        `${courseName} - ${place}`,
      ]);
      expect(tournament?.courses[0]?.name).toBe(courseName);
      expect(tournament?.location.displayLocation).toBe(displayLocation);
    },
  );

  test("has a blank course and location when there is no venue", async () => {
    const tournament = await getScheduledTournament();
    expect(tournament?.courses[0]?.name).toBe("");
    expect(tournament?.location).toMatchObject({
      city: "",
      country: "",
      countryCode: "",
    });
  });
});
