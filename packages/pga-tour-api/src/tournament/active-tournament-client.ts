import type {
  ActiveTournamentClient,
  TourCode,
} from "@putting-pals/putting-pals-core";
import * as cheerio from "cheerio";
import type { ApiTourCode } from "../generated/graphql";
import { mapDomainToApiTourCode } from "../utils/tour-code";

// pgatour.com's own frontend reads each tour's default tournament from this
// config. It is plain JSON, needs no API key, and covers every tour at once
const WEB_CONFIG_URL = "https://orchestrator-config.pgatour.com/web-config";

type WebConfig = {
  defaultTournaments?: Partial<
    Record<string, { id?: string; leaderboardId?: string }[]>
  >;
};

type NextDataProps = {
  props?: {
    pageProps?: {
      // Each tour has its own leaderboard page, which names the tour's active
      // leaderboard
      leaderboardId?: string;
      // Older shape: one leaderboard page listing every tour's tournament
      pageContext?: {
        tournaments?: {
          id?: string;
          leaderboardId?: string;
          tourCode?: string;
        }[];
      };
    };
  };
};

// pgatour.com serves one leaderboard page per tour
const LEADERBOARD_PATHS: Partial<Record<ApiTourCode, string>> = {
  R: "/leaderboard",
  H: "/korn-ferry-tour/leaderboard",
  S: "/pgatour-champions/leaderboard",
  Y: "/americas/leaderboard",
};

export class PgaTourWebScraperActiveTournamentClient
  implements ActiveTournamentClient
{
  constructor(
    private readonly baseUrl: string,
    private readonly webConfigUrl: string = WEB_CONFIG_URL,
  ) {
    this.baseUrl = baseUrl;
    this.webConfigUrl = webConfigUrl;
  }

  async getActiveTournamentId(tourCode: TourCode): Promise<string | undefined> {
    const apiTourCode = mapDomainToApiTourCode(tourCode);
    return (
      (await this.getFromWebConfig(apiTourCode)) ??
      (await this.getFromLeaderboardPage(apiTourCode))
    );
  }

  private async getFromWebConfig(
    apiTourCode: ApiTourCode,
  ): Promise<string | undefined> {
    try {
      const response = await fetch(this.webConfigUrl, { method: "GET" });
      if (!response.ok) {
        return undefined;
      }
      return parseDefaultTournamentId(await response.json(), apiTourCode);
    } catch {
      // Network error or not JSON: fall back to the leaderboard page
      return undefined;
    }
  }

  private async getFromLeaderboardPage(
    apiTourCode: ApiTourCode,
  ): Promise<string | undefined> {
    const path = LEADERBOARD_PATHS[apiTourCode] ?? "/leaderboard";
    const response = await fetch(`${this.baseUrl}${path}`, { method: "GET" });
    return parseActiveLeaderboardId(await response.text(), apiTourCode);
  }
}

/**
 * Reads `apiTourCode`'s default tournament from pgatour.com's web config. A
 * tour can list more than one (an alternate event in the same week); the
 * first is the one pgatour.com shows. Ids start with the tour code
 * (`R2026478`), which guards against a misfiled entry.
 */
export function parseDefaultTournamentId(
  webConfig: unknown,
  apiTourCode: ApiTourCode,
): string | undefined {
  const [first] =
    (webConfig as WebConfig | null)?.defaultTournaments?.[apiTourCode] ?? [];
  const id = first?.leaderboardId ?? first?.id;
  return id?.startsWith(apiTourCode) ? id : undefined;
}

/**
 * Reads the active leaderboard id for `apiTourCode` from a pgatour.com
 * leaderboard page's `__NEXT_DATA__`.
 */
export function parseActiveLeaderboardId(
  html: string,
  apiTourCode: ApiTourCode,
): string | undefined {
  const nextDataScript = cheerio.load(html)("#__NEXT_DATA__").html();
  if (!nextDataScript) {
    return undefined;
  }

  let pageProps: NonNullable<NextDataProps["props"]>["pageProps"];
  try {
    pageProps = (JSON.parse(nextDataScript) as NextDataProps).props?.pageProps;
  } catch {
    // Not valid JSON
    return undefined;
  }

  const leaderboardId = pageProps?.leaderboardId;
  if (leaderboardId?.startsWith(apiTourCode)) {
    return leaderboardId;
  }

  return pageProps?.pageContext?.tournaments?.find(
    (it) => it.tourCode === apiTourCode,
  )?.leaderboardId;
}
