"use server";

import { and, eq, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  getAttendanceRecordUpdateContext,
  getStudentQrCheckInContextByToken,
  getTeacherAttendanceSessionDialogData,
  resolveOrCreateAttendanceSession,
} from "./dal";
import { AttendanceStatus, attendanceStatusSchema } from "./dto";
import { revalidateAttendanceTags } from "./utils";
import { db } from "@/db";
import { attendanceQrTokens, attendanceRecords } from "@/db/schema/attendance";
import { teachers } from "@/db/schema/teachers";
import { permissionAction } from "@/lib/safe-action";

const generateAttendanceQrSchema = z.object({
  classId: z.uuid("Invalid class ID"),
  sessionId: z.uuid("Invalid session ID").optional(),
});

const toggleStudentAttendanceSchema = z.object({
  classId: z.uuid("Invalid class ID"),
  sessionId: z.uuid("Invalid session ID"),
  studentId: z.uuid("Invalid student ID"),
  status: attendanceStatusSchema,
});

const studentCheckInSchema = z.object({
  token: z.string().trim().min(8, "Invalid token"),
});

const ATTENDANCE_QR_RESOURCE = "attendanceQr";
const ATTENDANCE_RECORD_RESOURCE = "attendanceRecord";

async function issueAttendanceQrTokenMutation(sessionId: string, teacherId: string | null) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
  const token = randomUUID();

  await db
    .update(attendanceQrTokens)
    .set({
      revokedAt: now,
      updatedAt: now,
    })
    .where(
      and(eq(attendanceQrTokens.classSessionId, sessionId), isNull(attendanceQrTokens.revokedAt)),
    );

  await db.insert(attendanceQrTokens).values({
    classSessionId: sessionId,
    token,
    generatedByTeacherId: teacherId,
    expiresAt,
  });

  return { token, expiresAt };
}

async function upsertAttendanceRecordMutation(params: {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  source: "manual" | "qr";
  teacherId: string | null;
}) {
  await db
    .insert(attendanceRecords)
    .values({
      classSessionId: params.sessionId,
      studentId: params.studentId,
      status: params.status,
      source: params.source,
      markedByTeacherId: params.teacherId,
      markedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [attendanceRecords.classSessionId, attendanceRecords.studentId],
      set: {
        status: params.status,
        source: params.source,
        markedByTeacherId: params.teacherId,
        markedAt: new Date(),
        updatedAt: new Date(),
      },
    });
}

async function insertQrAttendanceRecordIfMissingMutation(sessionId: string, studentId: string) {
  const [insertedRecord] = await db
    .insert(attendanceRecords)
    .values({
      classSessionId: sessionId,
      studentId,
      status: "present",
      source: "qr",
      markedByTeacherId: null,
      markedAt: new Date(),
    })
    .onConflictDoNothing({
      target: [attendanceRecords.classSessionId, attendanceRecords.studentId],
    })
    .returning({ studentId: attendanceRecords.studentId });

  return Boolean(insertedRecord);
}

async function getActingTeacherId(userId: string, role?: string | null) {
  if (role === "admin") return null;

  const teacherRecord = await db.query.teachers.findFirst({
    where: eq(teachers.userId, userId),
  });

  return teacherRecord?.id ?? null;
}

export const generateAttendanceQr = permissionAction(ATTENDANCE_QR_RESOURCE, "create")
  .inputSchema(generateAttendanceQrSchema)
  .action(async ({ parsedInput, ctx }) => {
    const sessionResolution = await resolveOrCreateAttendanceSession(
      parsedInput.classId,
      parsedInput.sessionId,
      ctx.session.user.id,
      ctx.session.user.role,
    );
    if (!sessionResolution) {
      throw new Error("Unable to prepare attendance QR for this class/session");
    }
    const { sessionId, classId, teacherId } = sessionResolution;

    const { token, expiresAt } = await issueAttendanceQrTokenMutation(sessionId, teacherId);
    revalidateAttendanceTags(classId, sessionId);

    const dialogData = await getTeacherAttendanceSessionDialogData(
      classId,
      sessionId,
      ctx.session.user.id,
    );
    if (!dialogData) {
      throw new Error("Attendance session not found");
    }

    return { success: true, token, expiresAt, sessionId, dialogData };
  });

export const toggleStudentAttendance = permissionAction(ATTENDANCE_RECORD_RESOURCE, "update")
  .inputSchema(toggleStudentAttendanceSchema)
  .action(async ({ parsedInput, ctx }) => {
    const attendanceUpdateContext = await getAttendanceRecordUpdateContext({
      classId: parsedInput.classId,
      sessionId: parsedInput.sessionId,
      studentId: parsedInput.studentId,
    });
    if (!attendanceUpdateContext) {
      throw new Error("Unable to update attendance for this student/session");
    }

    await upsertAttendanceRecordMutation({
      sessionId: attendanceUpdateContext.sessionId,
      studentId: parsedInput.studentId,
      status: parsedInput.status,
      source: "manual",
      teacherId: await getActingTeacherId(ctx.session.user.id, ctx.session.user.role),
    });

    revalidateAttendanceTags(attendanceUpdateContext.classId, attendanceUpdateContext.sessionId);

    return { success: true };
  });

export const studentCheckInWithQr = permissionAction(ATTENDANCE_RECORD_RESOURCE, "create")
  .inputSchema(studentCheckInSchema)
  .action(async ({ parsedInput, ctx }) => {
    const checkInContext = await getStudentQrCheckInContextByToken(
      parsedInput.token,
      ctx.session.user.id,
    );
    if (!checkInContext) {
      throw new Error("Attendance token is invalid or expired");
    }

    if (!checkInContext.studentId) {
      throw new Error("Student profile not found");
    }

    if (!checkInContext.enrolledStudentId) {
      throw new Error("You are not enrolled in this class");
    }

    if (checkInContext.existingSource === "manual") {
      throw new Error("Teacher manual attendance is final for this session");
    }

    if (checkInContext.existingSource) {
      return {
        success: true,
        alreadyCheckedIn: true,
        sessionId: checkInContext.sessionId,
        classId: checkInContext.classId,
      };
    }

    const inserted = await insertQrAttendanceRecordIfMissingMutation(
      checkInContext.sessionId,
      checkInContext.studentId,
    );
    if (inserted) {
      revalidateAttendanceTags(checkInContext.classId, checkInContext.sessionId);
    }

    return {
      success: true,
      alreadyCheckedIn: !inserted,
      sessionId: checkInContext.sessionId,
      classId: checkInContext.classId,
    };
  });
