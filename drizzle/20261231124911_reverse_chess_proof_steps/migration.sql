CREATE TABLE "reverse_chess_proof_steps" (
	"puzzle_id" uuid,
	"position" smallint,
	"body" text NOT NULL,
	CONSTRAINT "reverse_chess_proof_steps_pkey" PRIMARY KEY("puzzle_id","position"),
	CONSTRAINT "reverse_chess_proof_steps_position_check" CHECK ("position" >= 1),
	CONSTRAINT "reverse_chess_proof_steps_body_check" CHECK (char_length("body") between 1 and 400)
);
--> statement-breakpoint
ALTER TABLE "reverse_chess_proof_steps" ADD CONSTRAINT "reverse_chess_proof_steps_puzzle_id_fk" FOREIGN KEY ("puzzle_id") REFERENCES "reverse_chess_puzzles"("puzzle_id") ON DELETE CASCADE;