import { Suspense } from "react";
import { DeskStage } from "../_components/desk";

/** The stage the Desk and the Casebook share: a layout is kept across its children, so the scene's canvas is too. */
export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <DeskStage />
      </Suspense>
      {children}
    </>
  );
}
