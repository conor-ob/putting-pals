import type { Tournament } from "@putting-pals/putting-pals-core";
import { createResolver } from "geo-resolve";
import usSubdivisions from "geo-resolve/data/subdivisions/US";
import { findCountry } from "../country/country";

// Kept apart from countries, so that "Georgia" is only ever the state here
// and without the US territories that are also countries, such as Puerto Rico
const usStates = createResolver({
  data: [usSubdivisions.filter((subdivision) => !("sameAs" in subdivision))],
});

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
  const state = usStates.resolve(input);
  const country = findCountry("US");
  if (state === null || country === null) {
    return null;
  }
  return {
    __typename: "State",
    city,
    state: state.name,
    stateCode: state.id.replace("US-", ""),
    country: country.name,
    countryCode: country.code,
    displayLocation: `${city}, ${state.name} • ${country.code}`,
  };
}

function locateInCountry(
  city: string,
  input = "",
): Tournament["location"] | null {
  const country = findCountry(input);
  if (country === null) {
    return null;
  }
  return {
    __typename: "Country",
    city,
    country: country.name,
    countryCode: country.code,
    displayLocation: `${city} • ${country.name}`,
  };
}
