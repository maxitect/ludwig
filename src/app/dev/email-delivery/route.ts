import { connection } from "next/server";
import { CONTACT_EMAIL } from "@/config/about";
import { env } from "@/env";
import { deliveryFor } from "@/lib/email/delivery";

/** What this server does with an email to the owner, the one real address it may send to outside production. The e2e suite asks before it starts. */
export async function GET() {
  await connection();
  if (env.VERCEL_ENV === "production") return new Response(null, { status: 404 });
  return Response.json(deliveryFor({ to: CONTACT_EMAIL, isProduction: false, hasKey: Boolean(env.RESEND_API_KEY) }));
}
