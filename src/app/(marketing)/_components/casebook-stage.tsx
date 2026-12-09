import { casebookPages } from "@/components/casebook/book-pages";
import { BookStage } from "@/components/casebook/book-stage";
import { getCasebook } from "@/lib/data/casebook";
import { getCurrentUser } from "@/lib/data/user";

/**
 * The Casebook's printed pages, in the stage on the Desk's URLs too, so the first spread can be painted while the Desk
 * is idle. On `/casebook` they are the Casebook: the 2D page, or the open book's pages where a scene shows.
 */
export async function CasebookStage() {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user) return null;
  const casebook = await getCasebook();
  return <BookStage pages={casebookPages(casebook, user.name)} />;
}
