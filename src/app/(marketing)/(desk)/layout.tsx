import { Suspense } from "react";
import { GridPaper } from "@/components/brand";
import { BookStageProvider } from "@/components/casebook/book-stage-context";
import { StageFrame } from "@/components/casebook/stage-frame";
import { CasebookStage } from "../_components/casebook-stage";
import { DeskStage } from "../_components/desk";

/**
 * The stage the Desk and the Casebook share. A layout is kept across its children, so the scene's canvas lives through
 * `/` (the proxy's rewrite to `/desk`), `/desk` and `/casebook`: on `/casebook` it is the Desk's scene with the book
 * open in hand. Both session reads stream in their own `Suspense`; the static shell is the frame.
 *
 * Each streamed part has its own parent (`display: contents`, so the frame's layout is unchanged). Sharing one, a press
 * that left `/` while its page and the Casebook's pages were still queued to reveal (`<!--$~-->`) interleaved their
 * boundaries' comment markers, so hiding the left page hid the open book's pages with it (T249 review).
 */
export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <BookStageProvider>
      <GridPaper className="flex-1 overflow-x-clip has-[.title-sequence]:contents">
        <StageFrame>
          <div className="contents">
            <Suspense fallback={<span hidden data-footer-pending />}>
              <DeskStage />
            </Suspense>
          </div>
          <div className="contents">{children}</div>
          <div className="contents">
            <Suspense fallback={<span hidden data-footer-pending />}>
              <CasebookStage />
            </Suspense>
          </div>
        </StageFrame>
      </GridPaper>
    </BookStageProvider>
  );
}
