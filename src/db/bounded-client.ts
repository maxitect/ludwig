import { Client, type ClientConfig } from "pg";

/** Well over the slowest wake of a sleeping compute, and far under the network's own timeout. */
export const CONNECT_TIMEOUT_MS = 15_000;

/**
 * Bounds opening a connection only, so a database that hangs still reaches the outage notice. The pool's own
 * `connectionTimeoutMillis` would also bound the wait for a free place, which a build's prerenders queue on.
 */
export class BoundedClient extends Client {
  constructor(config?: ClientConfig) {
    super({ ...config, connectionTimeoutMillis: CONNECT_TIMEOUT_MS });
  }
}
