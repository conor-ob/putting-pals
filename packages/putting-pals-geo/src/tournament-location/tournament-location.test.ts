import { expect, suite, test } from "vitest";
import { createTournamentLocation } from "./tournament-location";

suite("createTournamentLocation", () => {
  test.each([
    ["name", "Michigan"],
    ["code", "US-MI"],
  ])("locates a Tournament in a US state by its %s", (_, state) => {
    expect(createTournamentLocation({ city: "Plymouth", state })).toEqual({
      __typename: "State",
      city: "Plymouth",
      state: "Michigan",
      stateCode: "MI",
      country: "United States",
      countryCode: "USA",
      displayLocation: "Plymouth, Michigan • USA",
    });
  });

  test("locates a Tournament in a country", () => {
    expect(createTournamentLocation({ city: "Dubai", country: "UAE" })).toEqual(
      {
        __typename: "Country",
        city: "Dubai",
        country: "United Arab Emirates",
        countryCode: "UAE",
        displayLocation: "Dubai • United Arab Emirates",
      },
    );
  });

  test("locates a Tournament in a home nation", () => {
    expect(
      createTournamentLocation({ city: "Virginia Water", country: "England" }),
    ).toEqual({
      __typename: "Country",
      city: "Virginia Water",
      country: "England",
      countryCode: "ENG",
      displayLocation: "Virginia Water • England",
    });
  });

  test("locates a Tournament in Washington DC", () => {
    expect(
      createTournamentLocation({ city: "Washington", state: "US-DC" }),
    ).toMatchObject({
      stateCode: "DC",
      displayLocation: "Washington, Washington DC • USA",
    });
  });

  test.each([
    ["Czechia", "Czechia", "CZE"],
    ["Hong Kong", "Hong Kong", "HKG"],
    ["Singapore", "Singapore", "SGP"],
    ["Bahrain", "Bahrain", "BRN"],
    ["Türkiye", "Türkiye", "TUR"],
  ])("locates a Tournament in %s", (input, country, countryCode) => {
    expect(
      createTournamentLocation({ city: "City", country: input }),
    ).toMatchObject({ __typename: "Country", country, countryCode });
  });

  test("reads Puerto Rico as a country, not a US state", () => {
    expect(
      createTournamentLocation({
        city: "Rio Grande",
        state: "US-PR",
        country: "PR",
      }),
    ).toMatchObject({ __typename: "Country", countryCode: "PUR" });
  });

  test("reads Georgia as the country when given as a country", () => {
    expect(
      createTournamentLocation({ city: "Tbilisi", country: "Georgia" }),
    ).toMatchObject({ __typename: "Country", countryCode: "GEO" });
  });

  test("reads Georgia as the US state when given as a state", () => {
    expect(
      createTournamentLocation({
        city: "Augusta",
        state: "Georgia",
        country: "USA",
      }),
    ).toMatchObject({ __typename: "State", stateCode: "GA" });
  });

  test("falls back to the country when the state is not a US state", () => {
    expect(
      createTournamentLocation({
        city: "Toronto",
        state: "Ontario",
        country: "CAN",
      }),
    ).toMatchObject({ __typename: "Country", country: "Canada" });
  });

  test.each([
    ["unknown", { city: "Atlantis City", country: "Atlantis" }],
    ["empty", { city: "", state: "", country: "" }],
    ["missing", { city: "" }],
  ])("returns null when the place is %s", (_, place) => {
    expect(createTournamentLocation(place)).toBeNull();
  });
});
