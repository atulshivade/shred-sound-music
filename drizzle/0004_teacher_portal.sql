ALTER TYPE "public"."challenge_status" ADD VALUE 'PAUSED' BEFORE 'CLOSED';--> statement-breakpoint
CREATE TABLE "challenge_target" (
	"challenge_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	CONSTRAINT "challenge_target_challenge_id_student_id_pk" PRIMARY KEY("challenge_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "homework_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" text NOT NULL,
	"instructions" text,
	"due_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"level" text DEFAULT 'BEGINNER' NOT NULL,
	"song_category" text,
	"access" text DEFAULT 'FREE' NOT NULL,
	"video_provider" "video_provider" NOT NULL,
	"video_url" text NOT NULL,
	"video_external_id" text,
	"video_duration_seconds" integer,
	"thumbnail_url" text,
	"notes_url" text,
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"teacher_id" uuid NOT NULL,
	"note" text NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "challenge" ADD COLUMN "challenge_type" text DEFAULT 'PERFORMANCE' NOT NULL;--> statement-breakpoint
ALTER TABLE "challenge" ADD COLUMN "starts_at" timestamp;--> statement-breakpoint
ALTER TABLE "challenge" ADD COLUMN "target_mode" text DEFAULT 'ALL' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "house" text;--> statement-breakpoint
ALTER TABLE "xp_event" ADD COLUMN "reason" text;--> statement-breakpoint
ALTER TABLE "challenge_target" ADD CONSTRAINT "challenge_target_challenge_id_challenge_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenge"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_target" ADD CONSTRAINT "challenge_target_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_assignment" ADD CONSTRAINT "homework_assignment_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_assignment" ADD CONSTRAINT "homework_assignment_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_feedback" ADD CONSTRAINT "student_feedback_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_feedback" ADD CONSTRAINT "student_feedback_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenge_target_student_idx" ON "challenge_target" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "homework_assignment_student_idx" ON "homework_assignment" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "lesson_category_level_idx" ON "lesson" USING btree ("category","level");--> statement-breakpoint
CREATE INDEX "student_feedback_student_idx" ON "student_feedback" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "student_feedback_created_idx" ON "student_feedback" USING btree ("created_at");