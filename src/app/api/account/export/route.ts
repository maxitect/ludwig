import { accountLimitKey, EXPORT_LIMIT } from "@/config/account";
import { exportAccountData } from "@/lib/data/account-export";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { getCurrentUser } from "@/lib/data/user";

const headers = { "Cache-Control": "no-store" };

/** The signed-in player's own data as a JSON download. Dynamic, never cached, and limited per account. */
export async function GET() {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user) return new Response("Unauthorised", { status: 401, headers });
  if (!(await takeRateLimit(accountLimitKey("export", user.id), EXPORT_LIMIT))) {
    return new Response("Too many downloads. Try again later.", {
      status: 429,
      headers,
    });
  }
  const data = await exportAccountData();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ludwig-my-data.json"',
    },
  });
}
