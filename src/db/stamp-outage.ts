import { DrizzleQueryError } from "drizzle-orm";
import { causedByOutage, OUTAGE_DIGEST } from "@/utils/outage";

/**
 * Gives a query that failed for want of a database the outage digest. Next keeps a digest an error already has, and
 * sends the browser nothing else of it; any other error is given its own hash as before.
 */
export function stampOutageDigest() {
  Object.defineProperty(DrizzleQueryError.prototype, "digest", {
    configurable: true,
    get() {
      return causedByOutage(this) ? OUTAGE_DIGEST : undefined;
    },
    set(value) {
      Object.defineProperty(this, "digest", { value, writable: true, configurable: true, enumerable: true });
    },
  });
}
