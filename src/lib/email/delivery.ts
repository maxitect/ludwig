import { CONTACT_EMAIL } from "@/config/about";

const RESERVED = /^[^\s@,;]+@[^\s@,;]+\.(test|local)$/i;

type DeliveryInput = {
  to: string;
  isProduction: boolean;
  hasKey: boolean;
};

export type Delivery =
  | { action: "send" }
  | { action: "log" }
  | { action: "skip"; domain: string }
  | { action: "throw" };

const domainOf = (address: string) =>
  /@([^\s@>]+)>?$/.exec(address)?.[1] ?? "unknown";

/** Decides what happens to one email. Only production emails real people: elsewhere the recipient must be on a reserved domain (logged, it would only bounce) or be the owner's own address, and any other address is skipped with its domain only. A missing key throws in production alone. */
export function deliveryFor({ to, isProduction, hasKey }: DeliveryInput): Delivery {
  if (isProduction) {
    if (!hasKey) return { action: "throw" };
    return RESERVED.test(to) ? { action: "log" } : { action: "send" };
  }
  if (RESERVED.test(to)) return { action: "log" };
  if (to.toLowerCase() !== CONTACT_EMAIL.toLowerCase()) {
    return { action: "skip", domain: domainOf(to) };
  }
  return hasKey ? { action: "send" } : { action: "log" };
}
