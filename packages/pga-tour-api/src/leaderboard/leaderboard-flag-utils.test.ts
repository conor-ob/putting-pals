import { expect, suite, test } from "vitest";
import { getCountryFlag } from "./leaderboard-flag-utils";

const NO_OVERRIDE = "0";

suite("getCountryFlag", () => {
  test.each([
    ["POR", "PT"],
    ["SUI", "CH"],
    ["CRC", "CR"],
    ["BER", "BM"],
    ["BAH", "BS"],
    ["USA", "US"],
    ["RSA", "ZA"],
    ["GER", "DE"],
    ["ENG", "GB-ENG"],
    ["SCO", "GB-SCT"],
    ["WAL", "GB-WLS"],
    ["NIR", "GB-NIR"],
    ["BRN", "BH"],
  ])("converts %s to %s", (countryFlag, expected) => {
    expect(getCountryFlag({ id: NO_OVERRIDE, countryFlag })).toBe(expected);
  });

  test.each(["", "AIN"])(
    "uses the Player's override when the code is %j",
    (countryFlag) => {
      expect(getCountryFlag({ id: "29454", countryFlag })).toBe("AT");
    },
  );

  test.each(["", "AIN"])(
    "returns %j unchanged when the Player has no override",
    (countryFlag) => {
      expect(getCountryFlag({ id: NO_OVERRIDE, countryFlag })).toBe(
        countryFlag,
      );
    },
  );
});
