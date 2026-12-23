import { Read, formatCount, percent, settle } from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import type { AdminRange } from "@/config/admin";
import type { PromptId } from "@/config/prompts";
import { getAdminPrompts } from "@/lib/data/admin-overview";

const labels: Record<PromptId, string> = {
  streak: "Streak of two days",
  resume: "Came back to a puzzle",
  daily_email: "Morning email, no account",
  solves: "Third solve",
  casebook: "Casebook, signed out",
  account_email: "Morning email, account",
};

export async function ReasonsToReturn({ range, now }: { range: AdminRange; now: Date }) {
  const read = await settle("Prompts and the morning email", getAdminPrompts(range, now));
  return (
    <section aria-labelledby="reasons-to-return" className="flex flex-col gap-4">
      <h3 id="reasons-to-return" className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        Reasons to come back
      </h3>
      <Read read={read}>
        {({ prompts, ticked, subscribers }) => (
          <BarList
            id="chart-admin-prompts"
            question="Which lines are followed?"
            rows={prompts.map(({ id, shown, followed, signedUp }) => ({
              label: labels[id],
              detail: `${formatCount(shown)} shown · ${formatCount(followed)} followed (${percent(followed, shown)})${
                signedUp === null ? "" : ` · ${formatCount(signedUp)} signed up`
              }`,
              bars: [
                { name: "Shown", value: shown, tone: "foreground" },
                { name: "Followed", value: followed, tone: "primary" },
              ],
            }))}
            note={`Addresses without an account now: ${formatCount(subscribers.confirmed)} confirmed, ${formatCount(subscribers.pending)} waiting to confirm. Accounts made with the morning email ticked in this range: ${formatCount(ticked)}.`}
            table={{
              caption: "Lines shown, followed and turned into accounts",
              head: ["Line", "Shown", "Followed", "Signed up"],
              rows: prompts.map(({ id, shown, followed, signedUp }) => [labels[id], shown, followed, signedUp ?? "–"]),
            }}
          />
        )}
      </Read>
    </section>
  );
}
