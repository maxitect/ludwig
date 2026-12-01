import { readFileSync } from "node:fs";
import type { JSONReport, JSONReportSuite } from "@playwright/test/reporter";

const report: JSONReport = JSON.parse(readFileSync(process.argv[2], "utf8"));
const totals = new Map<string, number>();

function walk(suite: JSONReportSuite) {
  for (const spec of suite.specs)
    for (const test of spec.tests) {
      const key = `${test.projectName} ${spec.file}`;
      totals.set(key, (totals.get(key) ?? 0) + (test.results.at(-1)?.duration ?? 0));
    }
  suite.suites?.forEach(walk);
}
report.suites.forEach(walk);

console.log("| project and file | seconds |\n|---|---|");
for (const [key, ms] of [...totals].sort((a, b) => b[1] - a[1]).slice(0, 25))
  console.log(`| ${key} | ${Math.round(ms / 1000)} |`);
