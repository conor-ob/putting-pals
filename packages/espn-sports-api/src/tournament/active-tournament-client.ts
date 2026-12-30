import type {
  ActiveTournamentClient,
  TourCode,
} from "@putting-pals/putting-pals-core";
import type { EspnSportsApi } from "../api/espn-sports-api";
import type { ApiLeaderboardEvent } from "../leaderboard/domain/types";
import type { TourSchedule, TourScheduleEvent } from "../schedule/domain/types";

export class EspnSportsApiActiveTournamentClient
  implements ActiveTournamentClient
{
  constructor(private readonly espnSportsApi: EspnSportsApi) {
    this.espnSportsApi = espnSportsApi;
  }

  async getActiveTournamentId(tourCode: TourCode): Promise<string | undefined> {
    const leaderboard = await this.espnSportsApi.getLeaderboard(tourCode);

    const eventWithCompetitors = leaderboard.events.find(hasCompetitors);

    if (eventWithCompetitors !== undefined) {
      return eventWithCompetitors.id;
    }

    const event = leaderboard.events[0];

    if (event === undefined) {
      return undefined;
    }

    const schedule = await this.espnSportsApi.getTourSchedule(
      tourCode,
      event.season.year,
    );
    const events = getEventsByStartDate(schedule);
    const eventIndex = events.findIndex((e) => e.id === event.id);

    if (eventIndex === -1) {
      return undefined;
    }

    const mostRecentEventId = await this.getMostRecentPlayedEventId(
      tourCode,
      events.slice(0, eventIndex),
    );

    if (mostRecentEventId !== undefined) {
      return mostRecentEventId;
    }

    const previousSeason = schedule.seasons
      .filter((season) => season.year < event.season.year)
      .sort((a, b) => b.year - a.year)[0];

    if (previousSeason === undefined) {
      return undefined;
    }

    const previousSchedule = await this.espnSportsApi.getTourSchedule(
      tourCode,
      previousSeason.year,
    );

    return this.getMostRecentPlayedEventId(
      tourCode,
      getEventsByStartDate(previousSchedule),
    );
  }

  /**
   * Walks back from the latest event to one that has been played and has a
   * Leaderboard to show, which team events don't.
   */
  private async getMostRecentPlayedEventId(
    tourCode: TourCode,
    events: TourScheduleEvent[],
  ): Promise<string | undefined> {
    const playedEvents = events.filter(
      (event) =>
        event.status !== "pre" &&
        event.fullStatus.type.name !== "STATUS_CANCELED",
    );

    for (const { id } of playedEvents.reverse()) {
      const leaderboard = await this.espnSportsApi.getLeaderboard(tourCode, id);
      if (leaderboard.events.some((e) => e.id === id && hasCompetitors(e))) {
        return id;
      }
    }

    return undefined;
  }
}

function hasCompetitors(event: ApiLeaderboardEvent): boolean {
  return (event.competitions ?? []).some(
    (competition) => (competition.competitors ?? []).length > 0,
  );
}

function getEventsByStartDate(schedule: TourSchedule): TourScheduleEvent[] {
  return schedule.seasons
    .flatMap((season) => season.events ?? [])
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}
