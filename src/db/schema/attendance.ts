import { relations, sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { classes } from "./classes";
import { students } from "./students";
import { teachers } from "./teachers";

export const classSessions = pgTable(
  "class_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    sessionDate: date("session_date").notNull(),
    title: text("title"),
    startTime: text("start_time"),
    endTime: text("end_time"),
    status: text("status").notNull().default("completed"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => ({
    classSessionDateUnique: uniqueIndex("class_sessions_class_date_unique").on(
      table.classId,
      table.sessionDate,
    ),
    classDateIndex: index("class_sessions_class_date_idx").on(table.classId, table.sessionDate),
    statusCheck: check(
      "class_sessions_status_check",
      sql`${table.status} IN ('scheduled', 'completed')`,
    ),
  }),
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    classSessionId: uuid("class_session_id")
      .notNull()
      .references(() => classSessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("absent"),
    source: text("source"),
    markedByTeacherId: uuid("marked_by_teacher_id").references(() => teachers.id, {
      onDelete: "set null",
    }),
    markedAt: timestamp("marked_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.classSessionId, table.studentId] }),
    sessionIndex: index("attendance_records_session_idx").on(table.classSessionId),
    studentIndex: index("attendance_records_student_idx").on(table.studentId),
    statusCheck: check(
      "attendance_records_status_check",
      sql`${table.status} IN ('present', 'absent')`,
    ),
    sourceCheck: check(
      "attendance_records_source_check",
      sql`${table.source} IS NULL OR ${table.source} IN ('qr', 'manual')`,
    ),
  }),
);

export const attendanceQrTokens = pgTable(
  "attendance_qr_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classSessionId: uuid("class_session_id")
      .notNull()
      .references(() => classSessions.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    generatedByTeacherId: uuid("generated_by_teacher_id").references(() => teachers.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => ({
    tokenUnique: uniqueIndex("attendance_qr_tokens_token_unique").on(table.token),
    sessionIndex: index("attendance_qr_tokens_session_idx").on(table.classSessionId),
    sessionRevokedIndex: index("attendance_qr_tokens_session_revoked_idx").on(
      table.classSessionId,
      table.revokedAt,
    ),
  }),
);

export const classSessionsRelations = relations(classSessions, ({ one, many }) => ({
  class: one(classes, {
    fields: [classSessions.classId],
    references: [classes.id],
  }),
  attendanceRecords: many(attendanceRecords),
  qrTokens: many(attendanceQrTokens),
}));

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  classSession: one(classSessions, {
    fields: [attendanceRecords.classSessionId],
    references: [classSessions.id],
  }),
  student: one(students, {
    fields: [attendanceRecords.studentId],
    references: [students.id],
  }),
  markedByTeacher: one(teachers, {
    fields: [attendanceRecords.markedByTeacherId],
    references: [teachers.id],
  }),
}));

export const attendanceQrTokensRelations = relations(attendanceQrTokens, ({ one }) => ({
  classSession: one(classSessions, {
    fields: [attendanceQrTokens.classSessionId],
    references: [classSessions.id],
  }),
  generatedByTeacher: one(teachers, {
    fields: [attendanceQrTokens.generatedByTeacherId],
    references: [teachers.id],
  }),
}));
