CREATE TYPE "desk_place" AS ENUM('left-top', 'left-middle', 'left-bottom', 'right-top', 'right-middle', 'right-bottom', 'under-pad');--> statement-breakpoint
CREATE TABLE "case_file_paragraphs" (
	"case_slug" text,
	"position" smallint,
	"body" text NOT NULL,
	CONSTRAINT "case_file_paragraphs_pkey" PRIMARY KEY("case_slug","position"),
	CONSTRAINT "case_file_paragraphs_position_check" CHECK ("position" >= 1)
);
--> statement-breakpoint
CREATE TABLE "case_files" (
	"slug" text PRIMARY KEY,
	"title" text NOT NULL,
	"place" "desk_place" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "desk_lock_keys" (
	"place" "desk_place",
	"puzzle_id" uuid,
	CONSTRAINT "desk_lock_keys_pkey" PRIMARY KEY("place","puzzle_id")
);
--> statement-breakpoint
CREATE TABLE "desk_lock_puzzles" (
	"place" "desk_place",
	"puzzle_id" uuid,
	CONSTRAINT "desk_lock_puzzles_pkey" PRIMARY KEY("place","puzzle_id")
);
--> statement-breakpoint
CREATE TABLE "desk_lock_types" (
	"place" "desk_place",
	"type_key" text,
	CONSTRAINT "desk_lock_types_pkey" PRIMARY KEY("place","type_key")
);
--> statement-breakpoint
CREATE TABLE "desk_locks" (
	"place" "desk_place" PRIMARY KEY,
	"hint" text,
	"solve_threshold" smallint,
	CONSTRAINT "desk_locks_place_check" CHECK ("place" in ('left-top', 'right-top')),
	CONSTRAINT "desk_locks_solve_threshold_check" CHECK ("solve_threshold" > 0)
);
--> statement-breakpoint
CREATE TABLE "hidden_puzzles" (
	"puzzle_id" uuid PRIMARY KEY,
	"place" "desk_place",
	"case_slug" text,
	"case_position" smallint,
	CONSTRAINT "hidden_puzzles_case_slug_case_position_unique" UNIQUE("case_slug","case_position"),
	CONSTRAINT "hidden_puzzles_location_check" CHECK (("place" is null) <> ("case_slug" is null)),
	CONSTRAINT "hidden_puzzles_case_position_check" CHECK (("case_slug" is null) = ("case_position" is null) and "case_position" >= 1)
);
--> statement-breakpoint
ALTER TABLE "case_file_paragraphs" ADD CONSTRAINT "case_file_paragraphs_case_slug_case_files_slug_fkey" FOREIGN KEY ("case_slug") REFERENCES "case_files"("slug") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_keys" ADD CONSTRAINT "desk_lock_keys_place_desk_locks_place_fkey" FOREIGN KEY ("place") REFERENCES "desk_locks"("place") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_keys" ADD CONSTRAINT "desk_lock_keys_puzzle_id_hidden_puzzles_puzzle_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "hidden_puzzles"("puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_puzzles" ADD CONSTRAINT "desk_lock_puzzles_place_desk_locks_place_fkey" FOREIGN KEY ("place") REFERENCES "desk_locks"("place") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_puzzles" ADD CONSTRAINT "desk_lock_puzzles_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "puzzles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_types" ADD CONSTRAINT "desk_lock_types_place_desk_locks_place_fkey" FOREIGN KEY ("place") REFERENCES "desk_locks"("place") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "desk_lock_types" ADD CONSTRAINT "desk_lock_types_type_key_puzzle_types_key_fkey" FOREIGN KEY ("type_key") REFERENCES "puzzle_types"("key");--> statement-breakpoint
ALTER TABLE "hidden_puzzles" ADD CONSTRAINT "hidden_puzzles_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "puzzles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "hidden_puzzles" ADD CONSTRAINT "hidden_puzzles_case_slug_case_files_slug_fkey" FOREIGN KEY ("case_slug") REFERENCES "case_files"("slug");