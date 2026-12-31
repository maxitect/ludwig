import { execFileSync } from "node:child_process";

export const NEON_PROJECT = "bold-term-80947033";

/** One read of Neon's API with the existing `neonctl` login. */
export function neon<T>(path: string, query: Record<string, string> = {}): T {
  const args = ["api", path, ...Object.entries(query).flatMap(([key, value]) => ["-Q", `${key}=${value}`])];
  return JSON.parse(execFileSync("neonctl", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })) as T;
}
