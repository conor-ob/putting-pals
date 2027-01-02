import {
  NotFoundError,
  type Schedule,
  type Tournament,
} from "@putting-pals/putting-pals-core";
import { createTournamentLocation } from "@putting-pals/putting-pals-geo";
import type {
  ApiScheduleFieldsFragment,
  ApiScheduleTournamentFieldsFragment,
} from "../generated/graphql";
import { getImageUrl } from "../utils/image-utils";
import { stripParenthesizedYear } from "../utils/string-utils";

export function transformSchedule(
  schedule: ApiScheduleFieldsFragment,
  upcomingTournaments: ApiScheduleTournamentFieldsFragment[],
): Schedule {
  return {
    completed: schedule.completed.flatMap((scheduleMonth) =>
      scheduleMonth.tournaments
        .map((tournament) =>
          transformScheduleTournament(tournament, upcomingTournaments),
        )
        .map((tournament) => mapTournament(tournament)),
    ),
    upcoming: schedule.upcoming.flatMap((scheduleMonth) =>
      scheduleMonth.tournaments
        .map((tournament) =>
          transformScheduleTournament(tournament, upcomingTournaments),
        )
        .map((tournament) => mapTournament(tournament)),
    ),
  };
}

function transformScheduleTournament(
  tournament: ApiScheduleTournamentFieldsFragment,
  upcomingTournaments: ApiScheduleTournamentFieldsFragment[],
): ApiScheduleTournamentFieldsFragment {
  const upcomingTournament = upcomingTournaments.find(
    (upcomingTournament) => upcomingTournament.id === tournament.id,
  );

  if (upcomingTournament !== undefined) {
    return {
      ...tournament,
      status: upcomingTournament.status,
      tournamentName: stripParenthesizedYear(tournament.tournamentName),
    };
  } else {
    return {
      ...tournament,
      tournamentName: stripParenthesizedYear(tournament.tournamentName),
    };
  }
}

function mapTournament(
  tournament: ApiScheduleTournamentFieldsFragment,
): Tournament {
  return {
    __typename: "Tournament",
    id: tournament.id,
    name: stripParenthesizedYear(tournament.tournamentName),
    images: {
      logo: getImageUrl(tournament.tournamentLogoAsset, "png"),
      // biome-ignore lint/style/noNonNullAssertion: todo
      cover: getImageUrl(tournament.beautyImageAsset!, "png"),
    },
    schedule: {
      status: tournament.tournamentStatus,
      startDate: "",
      endDate: "",
      displayDate: tournament.date,
    },
    location: getTournamentLocation(tournament),
    courses: [
      {
        __typename: "Course",
        id: tournament.courseName,
        name: tournament.courseName,
      },
    ],
    status: mapTournamentStatus(tournament),
  };
}

function getTournamentLocation(
  tournament: ApiScheduleTournamentFieldsFragment,
): Tournament["location"] {
  const location = createTournamentLocation({
    city: tournament.city,
    state: tournament.state || `US-${tournament.stateCode}`,
    country: tournament.country || tournament.countryCode,
  });
  if (location === null) {
    throw new NotFoundError(`Country ${tournament.country} not found`);
  }
  return location;
}

// TODO status === "UPCOMING" if in future
function mapTournamentStatus(
  tournament: ApiScheduleTournamentFieldsFragment,
): Tournament["status"] {
  return {
    roundDisplay: tournament.status?.roundDisplay ?? "",
    roundStatus: tournament.status?.roundStatus ?? "OFFICIAL",
    roundStatusColor: tournament.status?.roundStatusColor ?? "GREEN",
    roundStatusDisplay: tournament.status?.roundStatusDisplay ?? "",
  };
}
