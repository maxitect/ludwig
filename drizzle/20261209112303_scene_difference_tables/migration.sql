CREATE TABLE "scene_difference_attempt_found" (
	"attempt_id" uuid,
	"puzzle_id" uuid DEFAULT NULL NOT NULL,
	"difference_index" smallint,
	CONSTRAINT "scene_difference_attempt_found_pkey" PRIMARY KEY("attempt_id","difference_index")
);
--> statement-breakpoint
CREATE TABLE "scene_difference_attempts" (
	"attempt_id" uuid PRIMARY KEY,
	"type_key" text GENERATED ALWAYS AS ('scene-difference') STORED NOT NULL,
	"puzzle_id" uuid DEFAULT NULL NOT NULL,
	CONSTRAINT "scene_difference_attempts_attempt_id_puzzle_id_unique" UNIQUE("attempt_id","puzzle_id")
);
--> statement-breakpoint
CREATE TABLE "scene_difference_differences" (
	"puzzle_id" uuid,
	"difference_index" smallint,
	"min_x" integer NOT NULL,
	"min_y" integer NOT NULL,
	"min_z" integer NOT NULL,
	"max_x" integer NOT NULL,
	"max_y" integer NOT NULL,
	"max_z" integer NOT NULL,
	"note" text NOT NULL,
	CONSTRAINT "scene_difference_differences_pkey" PRIMARY KEY("puzzle_id","difference_index"),
	CONSTRAINT "scene_difference_differences_difference_index_check" CHECK ("difference_index" between 0 and 14),
	CONSTRAINT "scene_difference_differences_x_check" CHECK ("min_x" < "max_x"),
	CONSTRAINT "scene_difference_differences_y_check" CHECK ("min_y" < "max_y"),
	CONSTRAINT "scene_difference_differences_z_check" CHECK ("min_z" < "max_z"),
	CONSTRAINT "scene_difference_differences_note_check" CHECK ("note" <> '')
);
--> statement-breakpoint
CREATE TABLE "scene_difference_puzzles" (
	"puzzle_id" uuid PRIMARY KEY,
	"type_key" text GENERATED ALWAYS AS ('scene-difference') STORED NOT NULL,
	"scene_key" text NOT NULL,
	CONSTRAINT "scene_difference_puzzles_scene_key_check" CHECK ("scene_key" <> '')
);
--> statement-breakpoint
ALTER TABLE "scene_difference_attempt_found" ADD CONSTRAINT "scene_difference_attempt_found_attempt_id_puzzle_id_fk" FOREIGN KEY ("attempt_id","puzzle_id") REFERENCES "scene_difference_attempts"("attempt_id","puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "scene_difference_attempt_found" ADD CONSTRAINT "scene_difference_attempt_found_difference_fk" FOREIGN KEY ("puzzle_id","difference_index") REFERENCES "scene_difference_differences"("puzzle_id","difference_index");--> statement-breakpoint
ALTER TABLE "scene_difference_attempts" ADD CONSTRAINT "scene_difference_attempts_attempt_id_puzzle_id_type_key_fk" FOREIGN KEY ("attempt_id","puzzle_id","type_key") REFERENCES "attempts"("id","puzzle_id","type_key") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "scene_difference_differences" ADD CONSTRAINT "scene_difference_differences_puzzle_id_fk" FOREIGN KEY ("puzzle_id") REFERENCES "scene_difference_puzzles"("puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "scene_difference_puzzles" ADD CONSTRAINT "scene_difference_puzzles_puzzle_id_type_key_fk" FOREIGN KEY ("puzzle_id","type_key") REFERENCES "puzzles"("id","type_key") ON DELETE CASCADE;