"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const STORAGE_KEY = "scene-warning";

export function sceneWarningAcknowledged() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function acknowledgeSceneWarning() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {}
}

export function forgetSceneWarning() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/** Asks before the 3D view is chosen on a device that may draw it slowly (T290). "Use 3D anyway" is not asked twice. */
export function SceneWarning({ open, onStay, onUse }: { open: boolean; onStay: () => void; onUse: () => void }) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onStay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>This desk may run slow.</AlertDialogTitle>
          <AlertDialogDescription>
            The 3D view asks a lot of a device, and this one may stutter, run hot or drain its battery. The plain view shows the same puzzles.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay in plain view</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              acknowledgeSceneWarning();
              onUse();
            }}
          >
            Use 3D anyway
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
