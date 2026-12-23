import { redirect } from "next/navigation";
import { stopEmail } from "@/lib/email/stop-email";

const tokenOf = (request: Request) => new URL(request.url).searchParams.get("token") ?? "";

/** A mail client's own unsubscribe button (RFC 8058): one POST, signed out, with the token from the email's header. */
export async function POST(request: Request) {
  return new Response(null, { status: (await stopEmail(tokenOf(request))) ? 200 : 400 });
}

/** A client that opens the header's link instead gets the page that asks: opening a link must change nothing. */
export function GET(request: Request) {
  redirect(`/unsubscribe?token=${encodeURIComponent(tokenOf(request))}`);
}
