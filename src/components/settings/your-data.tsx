import { Button } from "@/components/ui/button";
import { EXPORT_PATH } from "@/config/account";

export function YourData() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em]">
        Your data
      </h2>
      <p>
        Download a copy of what the site holds about you: your account,
        settings, favourites, every puzzle you started or finished with its
        saved entries, streaks and email choices, as a JSON file. It never
        holds a puzzle&apos;s answer.
      </p>
      <div>
        <Button asChild variant="secondary">
          <a href={EXPORT_PATH} download>
            Download my data
          </a>
        </Button>
      </div>
    </section>
  );
}
