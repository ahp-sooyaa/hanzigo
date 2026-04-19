CREATE TABLE "attendance_qr_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"class_session_id" uuid NOT NULL,
	"token" text NOT NULL,
	"generated_by_teacher_id" uuid,
	"expires_at" timestamp NOT NULL,
	"revoked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"class_session_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"status" text DEFAULT 'absent' NOT NULL,
	"source" text,
	"marked_by_teacher_id" uuid,
	"marked_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "attendance_records_class_session_id_student_id_pk" PRIMARY KEY("class_session_id","student_id"),
	CONSTRAINT "attendance_records_status_check" CHECK ("attendance_records"."status" IN ('present', 'absent')),
	CONSTRAINT "attendance_records_source_check" CHECK ("attendance_records"."source" IS NULL OR "attendance_records"."source" IN ('qr', 'manual'))
);
--> statement-breakpoint
CREATE TABLE "class_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"class_id" uuid NOT NULL,
	"session_date" date NOT NULL,
	"title" text,
	"start_time" text,
	"end_time" text,
	"status" text DEFAULT 'completed' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "class_sessions_status_check" CHECK ("class_sessions"."status" IN ('scheduled', 'completed'))
);
--> statement-breakpoint
ALTER TABLE "attendance_qr_tokens" ADD CONSTRAINT "attendance_qr_tokens_class_session_id_class_sessions_id_fk" FOREIGN KEY ("class_session_id") REFERENCES "public"."class_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_qr_tokens" ADD CONSTRAINT "attendance_qr_tokens_generated_by_teacher_id_teachers_id_fk" FOREIGN KEY ("generated_by_teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_class_session_id_class_sessions_id_fk" FOREIGN KEY ("class_session_id") REFERENCES "public"."class_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_marked_by_teacher_id_teachers_id_fk" FOREIGN KEY ("marked_by_teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_sessions" ADD CONSTRAINT "class_sessions_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_qr_tokens_token_unique" ON "attendance_qr_tokens" USING btree ("token");--> statement-breakpoint
CREATE INDEX "attendance_qr_tokens_session_idx" ON "attendance_qr_tokens" USING btree ("class_session_id");--> statement-breakpoint
CREATE INDEX "attendance_qr_tokens_session_revoked_idx" ON "attendance_qr_tokens" USING btree ("class_session_id","revoked_at");--> statement-breakpoint
CREATE INDEX "attendance_records_session_idx" ON "attendance_records" USING btree ("class_session_id");--> statement-breakpoint
CREATE INDEX "attendance_records_student_idx" ON "attendance_records" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "class_sessions_class_date_unique" ON "class_sessions" USING btree ("class_id","session_date");--> statement-breakpoint
CREATE INDEX "class_sessions_class_date_idx" ON "class_sessions" USING btree ("class_id","session_date");