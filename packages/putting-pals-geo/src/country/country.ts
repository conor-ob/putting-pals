import { createResolver } from "geo-resolve";
import countries from "geo-resolve/data/countries";
import gbSubdivisions from "geo-resolve/data/subdivisions/GB";

export type Country = {
  isoCode: string;
  /** IOC, or FIFA for a home nation, or ISO alpha-3 for places with neither */
  code: string;
  name: string;
};

// Home nations are GB subdivisions
const { resolve } = createResolver({ data: [countries, gbSubdivisions] });

const NAME_OVERRIDES: Record<string, string> = {
  HK: "Hong Kong", // geo-resolve: "Hong Kong SAR China"
};

/** Finds a country or home nation by its name or code. */
export function findCountry(input: string): Country | null {
  // Tour APIs send IOC codes, so read BRN as Bahrain (IOC), not Brunei (ISO)
  const entity = resolve(input, { from: ["ioc", "fifa"] }) ?? resolve(input);
  if (entity === null || entity.kind === "historic-country") {
    return null;
  }
  const code =
    entity.codes?.ioc ??
    entity.codes?.fifa ??
    (entity.kind === "country" ? entity.alpha3 : undefined);
  if (code === undefined) {
    return null; // a GB subdivision that isn't a home nation
  }
  return {
    isoCode: entity.id,
    code,
    name: NAME_OVERRIDES[entity.id] ?? entity.name,
  };
}

/** Converts a country's name or code to ISO 3166, e.g. `AE`, or `GB-ENG` for a home nation. */
export function getIsoCode(country: string): string | null {
  return findCountry(country)?.isoCode ?? null;
}
