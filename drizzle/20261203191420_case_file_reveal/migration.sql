ALTER TABLE "case_file_paragraphs" ADD COLUMN "reveal_position" smallint;--> statement-breakpoint
ALTER TABLE "case_file_paragraphs" ADD COLUMN "closes_case" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "case_file_paragraphs" ADD CONSTRAINT "case_file_paragraphs_reveal_fkey" FOREIGN KEY ("case_slug","reveal_position") REFERENCES "hidden_puzzles"("case_slug","case_position") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "case_file_paragraphs" ADD CONSTRAINT "case_file_paragraphs_reveal_check" CHECK (not ("reveal_position" is not null and "closes_case"));