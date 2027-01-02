import { expect, suite, test } from "vitest";
import { getIsoCode } from "./country";

suite("getIsoCode", () => {
  test.each([
    ["a name", "United Arab Emirates", "AE"],
    ["an IOC code", "RSA", "ZA"],
    ["an ISO code", "ZAF", "ZA"],
    ["a home nation", "England", "GB-ENG"],
    ["Hong Kong", "Hong Kong", "HK"],
    ["Bahrain", "Bahrain", "BH"],
    ["Bahrain's IOC code, which is also Brunei's ISO code", "BRN", "BH"],
  ])("converts %s", (_, country, isoCode) => {
    expect(getIsoCode(country)).toBe(isoCode);
  });

  test.each(["Atlantis", "TBD", "", "Kent"])(
    "returns null for %j, which is not a country",
    (country) => {
      expect(getIsoCode(country)).toBeNull();
    },
  );
});
