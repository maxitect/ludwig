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
  onPrint?: () => void;
};

export function PuzzleMenu({ deviceKeyboard, onReport, onPrint }: PuzzleMenuProps) {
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
        {onPrint && <DropdownMenuItem onSelect={onPrint}>Print</DropdownMenuItem>}
        <DropdownMenuItem onSelect={onReport}>
          Report a problem with this puzzle
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
