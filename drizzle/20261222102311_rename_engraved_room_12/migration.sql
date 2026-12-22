-- The engraving gives up the "Room 12" slug before the seed runs, so the seed updates the row in place and its attempts stay.
-- A no-op where the row is absent or already renamed.
UPDATE "puzzles" SET "slug" = 'the-state-bedchamber'
WHERE "type_key" = 'spot-difference'
  AND "slug" = 'room-12'
  AND NOT EXISTS (
    SELECT 1 FROM "puzzles"
    WHERE "type_key" = 'spot-difference' AND "slug" = 'the-state-bedchamber'
  );
