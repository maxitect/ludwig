/** Returns `url` with `_test` appended to its database name. */
export function testDatabaseUrl(url: string) {
  const parsed = new URL(url);
  parsed.pathname = `${parsed.pathname}_test`;
  return parsed.toString();
}

/** The `db` project runs this many files at once, each worker on its own copy of the test database. */
export const DB_WORKERS = 4;

/** The copy of the test database that worker `id` (1 to `DB_WORKERS`) has to itself. */
export function workerDatabaseUrl(testUrl: string, id: string | number) {
  const parsed = new URL(testUrl);
  parsed.pathname = `${parsed.pathname.replace(/_\d+$/, "")}_${id}`;
  return parsed.toString();
}
