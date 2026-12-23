/** The value as text, whatever order its keys and rows came in. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).sort().join()}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value) ?? "null";
  return `{${Object.entries(value)
    .filter(([, field]) => field !== undefined)
    .map(([key, field]) => `${key}:${canonical(field)}`)
    .sort()
    .join()}}`;
}

/** Whether two attempt states hold the same rows. The database returns them in an order of its own. */
export const sameState = (a: unknown, b: unknown) => canonical(a) === canonical(b);
