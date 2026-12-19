import { Suspense } from "react";
import { GridPaper } from "@/components/brand";
import { BookStageProvider } from "@/components/casebook/book-stage-context";
import { StageFrame } from "@/components/casebook/stage-frame";
import { SceneStart } from "@/components/desk/desk-scene/scene-start";
import { CasebookStage } from "../_components/casebook-stage";
import { DeskStage } from "../_components/desk";

/**
 * The stage the Desk and the Casebook share. A layout is kept across its children, so the scene's canvas lives through
 * `/` (the proxy's rewrite to `/desk`), `/desk` and `/casebook`: on `/casebook` it is the Desk's scene with the book
 * open in hand. Both session reads stream in their own `Suspense`; the static shell is the frame. Until the Desk's hero
 * arrives, what follows it stays hidden, so a page that streams first is never pushed down by the hero. `SceneStart`,
 * in the shell, asks for the scene's chunk as the shell hydrates, before the hero does.
 */
export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <BookStageProvider>
      <SceneStart />
      <GridPaper className="flex-1 overflow-x-clip has-[.title-sequence]:contents">
        <StageFrame>
          <Suspense fallback={<span hidden data-footer-pending data-stage-pending />}>
            <DeskStage />
          </Suspense>
          {children}
          <Suspense fallback={<span hidden data-footer-pending />}>
            <CasebookStage />
          </Suspense>
        </StageFrame>
      </GridPaper>
    </BookStageProvider>
  );
}
