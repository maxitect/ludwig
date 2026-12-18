import { casebookPages } from "@/components/casebook/book-pages";
import { BookStage } from "@/components/casebook/book-stage";
import { FlatCasebook } from "@/components/casebook/flat-casebook";
import { FlatStage } from "@/components/casebook/flat-stage";
import { getCasebook } from "@/lib/data/casebook";
import { getCurrentUser } from "@/lib/data/user";

/**
 * The Casebook's printed pages, in the stage on the Desk's URLs too, so the first spread can be painted while the Desk
 * is idle. On `/casebook` they are the open book's pages where a scene shows, and the plain page (`FlatCasebook`) where none does.
 */
export async function CasebookStage() {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user) return null;
  const casebook = await getCasebook();
  return (
    <>
      <BookStage pages={casebookPages(casebook, user.name)} />
      <FlatStage>
        <FlatCasebook casebook={casebook} />
      </FlatStage>
    </>
  );
}
