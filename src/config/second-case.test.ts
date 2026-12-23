import { describe, expect, it } from "vitest";
import { londonMidnight } from "@/utils/london-time";
import { SECOND_CASE_DATE, secondCasePublishedAt } from "./second-case";

describe("secondCasePublishedAt", () => {
  it("takes the committed date with no override, and is unpublished while that is null", () => {
    const committed = SECOND_CASE_DATE === null ? null : londonMidnight(SECOND_CASE_DATE);
    expect(secondCasePublishedAt({})).toEqual(committed);
    expect(secondCasePublishedAt({ SECOND_CASE_DATE: "" })).toEqual(committed);
  });

  it("takes London midnight of the environment's date, and refuses a malformed one", () => {
    expect(secondCasePublishedAt({ SECOND_CASE_DATE: "2020-07-07" })).toEqual(londonMidnight("2020-07-07"));
    expect(() => secondCasePublishedAt({ SECOND_CASE_DATE: "07/07/2020" })).toThrow();
    expect(() => secondCasePublishedAt({ SECOND_CASE_DATE: "2020-02-30" })).toThrow();
  });
});
