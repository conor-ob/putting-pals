import type {
  ActiveTournamentClient,
  TourCode,
} from "@putting-pals/putting-pals-core";
import type { ApiTourCode } from "../generated/graphql";
import { mapDomainToApiTourCode } from "../utils/tour-code";

type WebConfig = {
  defaultTournaments?: Partial<
    Record<string, { id?: string; leaderboardId?: string }[]>
  >;
};

/**
 * Reads each tour's active tournament from pgatour.com's web config
 * (`https://orchestrator-config.pgatour.com/web-config`), the JSON its own
 * frontend uses. It needs no API key and covers every tour at once.
 */
export class PgaTourWebConfigActiveTournamentClient
  implements ActiveTournamentClient
{
  constructor(private readonly webConfigUrl: string) {
    this.webConfigUrl = webConfigUrl;
  }

  async getActiveTournamentId(tourCode: TourCode): Promise<string | undefined> {
    const response = await fetch(this.webConfigUrl, { method: "GET" });
    if (!response.ok) {
      return undefined;
    }
    return parseDefaultTournamentId(
      await response.json(),
      mapDomainToApiTourCode(tourCode),
    );
  }
}

/**
 * Reads `apiTourCode`'s default tournament from pgatour.com's web config. A
 * tour can list more than one (an alternate event in the same week); the
 * first is the one pgatour.com shows. The id can carry another tour's prefix
 * when tours share an event: in the off-season `R` points at the PNC
 * Championship (`S2026600`) and `H` at Q-School (`R2026088`).
 */
export function parseDefaultTournamentId(
  webConfig: unknown,
  apiTourCode: ApiTourCode,
): string | undefined {
  const [first] =
    (webConfig as WebConfig | null)?.defaultTournaments?.[apiTourCode] ?? [];
  return first?.leaderboardId ?? first?.id;
}
