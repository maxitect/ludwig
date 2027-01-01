import { readFileSync } from "node:fs";
import path from "node:path";

export type Timed = { name: string; seconds: number };

type Suite = { title: string; specs?: Spec[]; suites?: Suite[] };
type Spec = { title: string; file: string; tests: { projectName: string; results: { duration: number }[] }[] };

/** The tests of a Playwright JSON report, one per project, with the time of every attempt. */
export function playwrightTimes(report: { suites: Suite[] }): Timed[] {
  const walk = (suite: Suite): Timed[] => [
    ...(suite.specs ?? []).flatMap((spec) =>
      spec.tests.map((test) => ({
        name: `[${test.projectName}] ${spec.file} ${spec.title}`,
        seconds: test.results.reduce((sum, result) => sum + result.duration, 0) / 1000,
      })),
    ),
    ...(suite.suites ?? []).flatMap(walk),
  ];
  return report.suites.flatMap(walk);
}

type VitestReport = { testResults: { name: string; assertionResults: { fullName: string; duration?: number | null }[] }[] };

export function vitestTimes(report: VitestReport, root: string): Timed[] {
  return report.testResults.flatMap((file) =>
    file.assertionResults.map((test) => ({
      name: `${path.relative(root, file.name)} ${test.fullName}`,
      seconds: (test.duration ?? 0) / 1000,
    })),
  );
}

export function readReport<T>(file: string): T | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return undefined;
  }
}

export function slowest(times: Timed[], count = 10): string {
  return [...times]
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, count)
    .map(({ name, seconds }) => `  ${seconds.toFixed(1).padStart(6)}s ${name}`)
    .join("\n");
}
