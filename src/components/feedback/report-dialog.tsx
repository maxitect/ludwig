"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackForm } from "./feedback-form";

/** Mounted only while open, so each report starts empty. */
export function ReportDialog({
  puzzleId,
  onClose,
}: {
  puzzleId: string;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report a problem</DialogTitle>
          <DialogDescription>
            About this puzzle. What you have entered in it is not sent.
          </DialogDescription>
        </DialogHeader>
        <FeedbackForm puzzleId={puzzleId} />
      </DialogContent>
    </Dialog>
  );
}
