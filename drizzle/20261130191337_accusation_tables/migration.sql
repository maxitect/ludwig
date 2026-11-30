CREATE TYPE "accusation_kind" AS ENUM('who', 'how', 'when');--> statement-breakpoint
CREATE TABLE "accusation_attempt_choices" (
	"attempt_id" uuid,
	"puzzle_id" uuid DEFAULT NULL NOT NULL,
	"kind" "accusation_kind",
	"option_id" uuid NOT NULL,
	CONSTRAINT "accusation_attempt_choices_pkey" PRIMARY KEY("attempt_id","kind")
);
--> statement-breakpoint
CREATE TABLE "accusation_attempts" (
	"attempt_id" uuid PRIMARY KEY,
	"type_key" text GENERATED ALWAYS AS ('accusation') STORED NOT NULL,
	"puzzle_id" uuid DEFAULT NULL NOT NULL,
	CONSTRAINT "accusation_attempts_attempt_id_puzzle_id_unique" UNIQUE("attempt_id","puzzle_id")
);
--> statement-breakpoint
CREATE TABLE "accusation_fact_eliminations" (
	"puzzle_id" uuid NOT NULL,
	"fact_id" uuid,
	"option_id" uuid,
	CONSTRAINT "accusation_fact_eliminations_pkey" PRIMARY KEY("fact_id","option_id")
);
--> statement-breakpoint
CREATE TABLE "accusation_facts" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"puzzle_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"sentence" text NOT NULL,
	"source_puzzle_id" uuid NOT NULL,
	CONSTRAINT "accusation_facts_puzzle_id_id_unique" UNIQUE("puzzle_id","id"),
	CONSTRAINT "accusation_facts_puzzle_id_position_unique" UNIQUE("puzzle_id","position"),
	CONSTRAINT "accusation_facts_position_check" CHECK ("position" >= 0),
	CONSTRAINT "accusation_facts_sentence_check" CHECK (char_length("sentence") between 1 and 280)
);
--> statement-breakpoint
CREATE TABLE "accusation_options" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"puzzle_id" uuid NOT NULL,
	"kind" "accusation_kind" NOT NULL,
	"position" smallint NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "accusation_options_puzzle_id_id_unique" UNIQUE("puzzle_id","id"),
	CONSTRAINT "accusation_options_puzzle_id_id_kind_unique" UNIQUE("puzzle_id","id","kind"),
	CONSTRAINT "accusation_options_puzzle_id_kind_position_unique" UNIQUE("puzzle_id","kind","position"),
	CONSTRAINT "accusation_options_puzzle_id_label_unique" UNIQUE("puzzle_id","label"),
	CONSTRAINT "accusation_options_position_check" CHECK ("position" >= 0),
	CONSTRAINT "accusation_options_label_check" CHECK (char_length("label") between 1 and 80)
);
--> statement-breakpoint
CREATE TABLE "accusation_puzzles" (
	"puzzle_id" uuid PRIMARY KEY,
	"type_key" text GENERATED ALWAYS AS ('accusation') STORED NOT NULL,
	"brief" text NOT NULL,
	CONSTRAINT "accusation_puzzles_brief_check" CHECK (char_length("brief") between 1 and 280)
);
--> statement-breakpoint
ALTER TABLE "accusation_attempt_choices" ADD CONSTRAINT "accusation_attempt_choices_attempt_id_puzzle_id_fk" FOREIGN KEY ("attempt_id","puzzle_id") REFERENCES "accusation_attempts"("attempt_id","puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_attempt_choices" ADD CONSTRAINT "accusation_attempt_choices_option_fk" FOREIGN KEY ("puzzle_id","option_id","kind") REFERENCES "accusation_options"("puzzle_id","id","kind");--> statement-breakpoint
ALTER TABLE "accusation_attempts" ADD CONSTRAINT "accusation_attempts_attempt_id_puzzle_id_type_key_fk" FOREIGN KEY ("attempt_id","puzzle_id","type_key") REFERENCES "attempts"("id","puzzle_id","type_key") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_fact_eliminations" ADD CONSTRAINT "accusation_fact_eliminations_fact_fk" FOREIGN KEY ("puzzle_id","fact_id") REFERENCES "accusation_facts"("puzzle_id","id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_fact_eliminations" ADD CONSTRAINT "accusation_fact_eliminations_option_fk" FOREIGN KEY ("puzzle_id","option_id") REFERENCES "accusation_options"("puzzle_id","id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_facts" ADD CONSTRAINT "accusation_facts_source_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("source_puzzle_id") REFERENCES "puzzles"("id");--> statement-breakpoint
ALTER TABLE "accusation_facts" ADD CONSTRAINT "accusation_facts_puzzle_id_fk" FOREIGN KEY ("puzzle_id") REFERENCES "accusation_puzzles"("puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_options" ADD CONSTRAINT "accusation_options_puzzle_id_fk" FOREIGN KEY ("puzzle_id") REFERENCES "accusation_puzzles"("puzzle_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "accusation_puzzles" ADD CONSTRAINT "accusation_puzzles_puzzle_id_type_key_fk" FOREIGN KEY ("puzzle_id","type_key") REFERENCES "puzzles"("id","type_key") ON DELETE CASCADE;