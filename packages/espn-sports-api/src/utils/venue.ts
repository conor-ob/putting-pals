/**
 * Splits an ESPN venue, `<course> - <city>, <state or country>`. Course names
 * can contain hyphens, so the separator is the last one with spaces around it.
 */
export function parseVenue(venue: string): {
  courseName: string;
  city: string;
  stateOrCountry: string;
} {
  const parts = venue.split(" - ");
  const place = parts.length > 1 ? (parts.pop() ?? "") : "";
  const [city = "", stateOrCountry = ""] = place.split(",");
  return {
    courseName: parts.join(" - ").trim(),
    city: city.trim(),
    stateOrCountry: stateOrCountry.trim(),
  };
}
