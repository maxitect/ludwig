import { readFileSync } from "node:fs";
import type { JsonTestResults } from "vitest/node";

const report: JsonTestResults = JSON.parse(readFileSync(process.argv[2], "utf8"));
const rows = report.testResults
  .map((file) => ({
    name: file.name.replace(`${process.cwd()}/`, ""),
    seconds: (file.endTime - file.startTime) / 1000,
    tests: file.assertionResults.length,
  }))
  .sort((a, b) => b.seconds - a.seconds);

console.log("| file | tests | seconds |\n|---|---|---|");
for (const { name, tests, seconds } of rows.slice(0, 25))
  console.log(`| ${name} | ${tests} | ${Math.round(seconds)} |`);
console.log(`\n${report.numTotalTests} tests in ${rows.length} files`);
