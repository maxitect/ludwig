/** Minimal types for `node:sqlite`, which the pinned `@types/node` 20 predates. */
declare module "node:sqlite" {
  type Value = string | number | null;
  interface StatementSync {
    get(...params: Value[]): unknown;
    run(...params: Value[]): unknown;
  }
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}
