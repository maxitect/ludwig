import "server-only";
import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend } from "resend";
import { env } from "@/env";
import { deliveryFor } from "./delivery";

type Email = {
  to: string;
  subject: string;
  react: ReactElement;
  idempotencyKey?: string;
};

/** Renders the template to HTML and plain text, then sends it through Resend. Only production emails real people (`deliveryFor`): elsewhere an address off the allowlist is logged by domain and skipped, and the caller sees it as sent. */
export async function sendEmail({ to, subject, react, idempotencyKey }: Email) {
  const delivery = deliveryFor({
    to,
    isProduction: env.VERCEL_ENV === "production",
    hasKey: Boolean(env.RESEND_API_KEY),
  });
  if (delivery.action === "throw") {
    throw new Error("RESEND_API_KEY is not set");
  }
  if (delivery.action === "skip") {
    console.log(
      `[email] skipped outside production: to=*@${delivery.domain} subject="${subject}"`,
    );
    return;
  }
  const [html, text] = await Promise.all([
    render(react),
    render(react, { plainText: true }),
  ]);
  if (delivery.action === "log" || !env.RESEND_API_KEY) {
    console.log(`[email] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  const { error } = await new Resend(env.RESEND_API_KEY).emails.send(
    { from: env.EMAIL_FROM, to, subject, text, html },
    idempotencyKey ? { idempotencyKey } : undefined,
  );
  if (error) throw new Error(`Email send failed: ${error.message}`);
}
