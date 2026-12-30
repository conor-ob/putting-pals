import type {
  Tournament,
  TournamentStatus,
} from "@putting-pals/putting-pals-core";
import { NotFoundError } from "@putting-pals/putting-pals-core";
import { createTournamentLocation } from "@putting-pals/putting-pals-geo";
import { formatISO, parse } from "date-fns";
import { TournamentSchema } from "../../../putting-pals-core/src/tournament/domain/schemas";
import type { ApiTournamentFieldsFragment } from "../generated/graphql";
import { getImageUrl } from "../utils/image-utils";
import { stripParenthesizedYear } from "../utils/string-utils";

export function transformTournament(
  tournament: ApiTournamentFieldsFragment,
): Tournament {
  const transformedTournament = {
    ...tournament,
    name: stripParenthesizedYear(tournament.tournamentName),
    images: {
      // biome-ignore lint/style/noNonNullAssertion: should always be defined
      logo: getImageUrl(tournament.tournamentLogoAsset[0]!, "png"),
      cover: getImageUrl(tournament.beautyImageAsset, "png"),
    },
    schedule: parseDate(tournament.tournamentStatus, tournament.displayDate),
    location: getTournamentLocation(tournament),
    courses: tournament.courses.map((course) => ({
      __typename: "Course",
      id: course.id,
      name: course.courseName,
    })),
    status: {
      roundDisplay: tournament.roundDisplay,
      roundStatus: tournament.roundStatus,
      roundStatusColor: tournament.roundStatusColor,
      roundStatusDisplay: tournament.roundStatusDisplay,
    },
    weather: tournament.weather
      ? {
          temperature: tournament.weather.tempC,
          condition: tournament.weather.condition,
        }
      : undefined,
  } satisfies Tournament;
  return TournamentSchema.parse(transformedTournament);
}

/**
 * Parses display date strings in two formats:
 * - "Jan 29 - Feb 1, 2026" (different months: end date includes month)
 * - "Jan 29 - 30, 2026" (same month: end date is day and year only)
 */
export function parseDate(
  tournamentStatus: TournamentStatus,
  displayDate: string,
): {
  status: TournamentStatus;
  startDate: string;
  endDate: string;
  displayDate: string;
} {
  const parts = displayDate.split(" - ");
  const startPart = parts[0]?.trim();
  const endPart = parts[1]?.trim();
  if (!startPart || !endPart) {
    return {
      status: tournamentStatus,
      startDate: "",
      endDate: "",
      displayDate,
    };
  }
  const yearMatch = displayDate.match(/,\s*(\d{4})\s*$/);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());

  const startDateStr = `${startPart}, ${year}`;

  // End part has month (e.g. "Feb 1, 2026") or same-month day only (e.g. "30, 2026")
  const endHasMonth = /^[A-Za-z]{3}\s+\d+/.test(endPart);
  const endDateStr = endHasMonth
    ? endPart
    : `${startPart.replace(/\s*\d+\s*$/, "").trim()} ${endPart}`;

  const parsedStart = parse(startDateStr, "MMM d, yyyy", new Date());
  const parsedEnd = parse(endDateStr, "MMM d, yyyy", new Date());
  return {
    status: tournamentStatus,
    startDate: formatISO(parsedStart),
    endDate: formatISO(parsedEnd),
    displayDate,
  };
}

export function parseStartDate(
  tournament: ApiTournamentFieldsFragment,
): string {
  return parseDate(tournament.tournamentStatus, tournament.displayDate)
    .startDate;
}

export function parseEndDate(tournament: ApiTournamentFieldsFragment): string {
  return parseDate(tournament.tournamentStatus, tournament.displayDate).endDate;
}

function getTournamentLocation(
  tournament: ApiTournamentFieldsFragment,
): Tournament["location"] {
  const location = createTournamentLocation({
    city: tournament.city,
    state: tournament.state,
    country: tournament.country,
  });
  if (location === null) {
    throw new NotFoundError(`Country ${tournament.country} not found`);
  }
  return location;
}
