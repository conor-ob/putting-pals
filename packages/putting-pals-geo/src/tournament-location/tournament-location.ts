import { resolve } from "@putting-pals/iso-countries";
import type { Tournament } from "@putting-pals/putting-pals-core";

/**
 * Locates a Tournament in a US state if `state` is one, otherwise in `country`.
 * Both take a name or a code; state codes are ISO 3166-2, e.g. `US-MI`.
 */
export function createTournamentLocation({
  city,
  state,
  country,
}: {
  city: string;
  state?: string;
  country?: string;
}): Tournament["location"] | null {
  return locateInState(city, state) ?? locateInCountry(city, country);
}

function locateInState(
  city: string,
  input = "",
): Tournament["location"] | null {
  const state = resolve(input);
  if (state?.__typename !== "State") {
    return null;
  }
  const country = resolve(state.parent);
  if (country?.__typename !== "Country") {
    return null;
  }
  return {
    __typename: "State",
    city,
    state: state.name,
    stateCode: state.iso2.replace("US-", ""),
    country: country.name,
    countryCode: country.ioc ?? country.iso3,
    displayLocation: `${city}, ${state.name} • ${country.iso3}`,
  };
}

function locateInCountry(
  city: string,
  input = "",
): Tournament["location"] | null {
  const country = resolve(input);
  if (country === null || country.__typename === "State") {
    return null;
  }
  return {
    __typename: "Country",
    city,
    country: country.name,
    countryCode: country.ioc ?? country.iso3,
    displayLocation: `${city} • ${country.name}`,
  };
}
