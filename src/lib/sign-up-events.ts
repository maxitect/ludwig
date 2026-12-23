import "server-only";
import { headers } from "next/headers";
import { userAgent } from "next/server";
import { z } from "zod";
import { DEVICE_TYPES, type EventKindKey } from "@/config/analytics";
import { PROMPTS, type SignUpPromptId } from "@/config/prompts";
import { recordEvent } from "@/lib/data/analytics";

const signUpPrompts = PROMPTS.flatMap((prompt) => (prompt.signUp ? [prompt.id] : [])) as SignUpPromptId[];

export const signUpFromSchema = z.enum(signUpPrompts);

/**
 * Counts an account made from a prompt's link, and one made with the morning email ticked. The form says whether events
 * are being counted (production only), so this follows the rule the browser's events do. No visitor id and no account.
 */
export async function recordSignUp(formData: FormData, notifyDigest: boolean) {
  if (formData.get("counted") !== "on") return;
  const from = signUpFromSchema.safeParse(formData.get("from"));
  const kinds: EventKindKey[] = [
    ...(from.success ? [`prompt_${from.data}_signed_up` as const] : []),
    ...(notifyDigest ? (["signup_email_ticked"] as const) : []),
  ];
  if (kinds.length === 0) return;
  const requestHeaders = await headers();
  const { device, isBot } = userAgent({ headers: requestHeaders });
  if (isBot) return;
  const country = requestHeaders.get("x-vercel-ip-country");
  try {
    for (const kindKey of kinds) {
      await recordEvent({
        kindKey,
        puzzleId: null,
        visitorId: null,
        signedIn: false,
        country: country && /^[A-Z]{2}$/.test(country) ? country : null,
        deviceType: device.type === "mobile" || device.type === "tablet" ? device.type : DEVICE_TYPES[0],
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        standalone: false,
      });
    }
  } catch {
    // A count never fails a sign-up that has happened.
    console.error("[analytics] sign-up event not recorded");
  }
}
