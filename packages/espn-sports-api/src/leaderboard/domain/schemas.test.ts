import { expect, suite, test } from "vitest";
import { ApiLeaderboardEventSchema } from "./schemas";

suite("ApiLeaderboardEventSchema", () => {
  const { competitions } = ApiLeaderboardEventSchema.shape;

  test("drops the nested match play sessions of a team event", () => {
    expect(competitions.parse([[{ id: "11574" }], [{ id: "11568" }]])).toEqual(
      [],
    );
  });

  test("accepts an event with no competitions", () => {
    expect(competitions.parse(undefined)).toBeUndefined();
  });

  test("still rejects a malformed stroke play competition", () => {
    expect(competitions.safeParse([{ id: 1 }]).success).toBe(false);
  });
});
