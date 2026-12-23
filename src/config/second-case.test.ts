import { describe, expect, it } from "vitest";
import { londonMidnight } from "@/utils/london-time";
import { SECOND_CASE_DATE, secondCasePublishedAt } from "./second-case";

describe("secondCasePublishedAt", () => {
  it("is unpublished until the date is set", () => {
    expect(SECOND_CASE_DATE).toBeNull();
    expect(secondCasePublishedAt({})).toBeNull();
    expect(secondCasePublishedAt({ SECOND_CASE_DATE: "" })).toBeNull();
  });

  it("takes London midnight of the environment's date, and refuses a malformed one", () => {
    expect(secondCasePublishedAt({ SECOND_CASE_DATE: "2020-07-07" })).toEqual(londonMidnight("2020-07-07"));
    expect(() => secondCasePublishedAt({ SECOND_CASE_DATE: "07/07/2020" })).toThrow();
    expect(() => secondCasePublishedAt({ SECOND_CASE_DATE: "2020-02-30" })).toThrow();
  });
});
