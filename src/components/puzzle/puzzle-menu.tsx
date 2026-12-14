"use client";

import { useOpenRequested } from "@/components/after-hydration";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setDeviceKeyboard } from "@/puzzles/_shared/puzzle-keyboard";
import { PuzzleMenuButton } from "./puzzle-menu-button";

export type PuzzleMenuProps = {
  deviceKeyboard: boolean;
  onReport: () => void;
};

export function PuzzleMenu({ deviceKeyboard, onReport }: PuzzleMenuProps) {
  const openRequested = useOpenRequested();
  return (
    <DropdownMenu defaultOpen={openRequested}>
      <DropdownMenuTrigger asChild>
        <PuzzleMenuButton />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuCheckboxItem
          checked={deviceKeyboard}
          onCheckedChange={setDeviceKeyboard}
        >
          Use my device&apos;s keyboard
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem onSelect={onReport}>
          Report a problem with this puzzle
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
