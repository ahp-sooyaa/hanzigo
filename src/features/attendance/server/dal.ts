import "server-only";
import { and, count, desc, eq, gt, ilike, isNull, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { attendanceQrTokens, attendanceRecords, classSessions } from "@/db/schema/attendance";
import { user } from "@/db/schema/auth";
import { classes } from "@/db/schema/classes";
import { enrollments } from "@/db/schema/enrollments";
import { students } from "@/db/schema/students";
import { teachers } from "@/db/schema/teachers";
import {
  AttendanceDialogDataDTO,
  AttendanceRecordUpdateContextDTO,
  AttendanceSessionResolutionDTO,
  AttendanceSessionSummaryDTO,
  AttendanceStudentStateDTO,
  StudentAttendanceHistoryItemDTO,
  StudentQrCheckInContextDTO,
  mapToAttendanceRecordUpdateContextDTO,
  mapToAttendanceSessionResolutionDTO,
  mapToAttendanceSessionSummaryDTO,
  mapToAttendanceStudentStateDTO,
  mapToStudentAttendanceHistoryItemDTO,
  mapToStudentQrCheckInContextDTO,
} from "@/features/attendance/server/dto";

async function getClassAccessContext(
  classId: string,
): Promise<{ classId: string; teacherId: string } | null> {
  const classRecord = await db.query.classes.findFirst({
    where: eq(classes.id, classId),
  });
  if (!classRecord) return null;

  return { classId: classRecord.id, teacherId: classRecord.teacherId };
}

async function getEnrollmentCount(classId: string): Promise<number> {
  const [{ value }] = await db
    .select({ value: count() })
    .from(enrollments)
    .where(eq(enrollments.classId, classId));
  return value;
}

export async function getTeacherAttendanceSessions(
  classId: string,
  _userId: string,
  searchQuery: string,
): Promise<AttendanceSessionSummaryDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`class-attendance-sessions:${classId}`);

  const classAccessContext = await getClassAccessContext(classId);
  if (!classAccessContext) return [];

  const searchValue = searchQuery.trim();
  const whereConditions = [eq(classSessions.classId, classAccessContext.classId)];

  if (searchValue.length > 0) {
    const likeSearch = `%${searchValue}%`;
    whereConditions.push(
      or(
        ilike(classSessions.title, likeSearch),
        sql`${classSessions.sessionDate}::text ILIKE ${likeSearch}`,
      )!,
    );
  }

  const sessions = await db
    .select({
      id: classSessions.id,
      classId: classSessions.classId,
      sessionDate: classSessions.sessionDate,
      title: classSessions.title,
      startTime: classSessions.startTime,
      endTime: classSessions.endTime,
      status: classSessions.status,
      presentCount:
        sql<number>`count(case when ${attendanceRecords.status} = 'present' then 1 end)`.mapWith(
          Number,
        ),
    })
    .from(classSessions)
    .leftJoin(attendanceRecords, eq(attendanceRecords.classSessionId, classSessions.id))
    .where(and(...whereConditions))
    .groupBy(
      classSessions.id,
      classSessions.classId,
      classSessions.sessionDate,
      classSessions.title,
      classSessions.startTime,
      classSessions.endTime,
      classSessions.status,
      classSessions.createdAt,
    )
    .orderBy(desc(classSessions.sessionDate), desc(classSessions.createdAt));

  const totalStudents = await getEnrollmentCount(classAccessContext.classId);
  return sessions.map((session) =>
    mapToAttendanceSessionSummaryDTO({
      ...session,
      totalStudents,
      presentCount: session.presentCount,
      absentCount: Math.max(totalStudents - session.presentCount, 0),
    }),
  );
}

export async function getStudentAttendanceHistory(
  classId: string,
  userId: string,
): Promise<StudentAttendanceHistoryItemDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`class-attendance-sessions:${classId}`, `enrollments:student:${userId}`);

  const studentRecord = await db.query.students.findFirst({
    where: eq(students.userId, userId),
  });
  if (!studentRecord) return [];

  const enrollment = await db.query.enrollments.findFirst({
    where: and(eq(enrollments.classId, classId), eq(enrollments.studentId, studentRecord.id)),
  });
  if (!enrollment) return [];

  const rows = await db
    .select({
      sessionId: classSessions.id,
      classId: classSessions.classId,
      sessionDate: classSessions.sessionDate,
      startTime: classSessions.startTime,
      endTime: classSessions.endTime,
      instructorName: user.name,
      status: attendanceRecords.status,
    })
    .from(classSessions)
    .innerJoin(classes, eq(classSessions.classId, classes.id))
    .innerJoin(teachers, eq(classes.teacherId, teachers.id))
    .innerJoin(user, eq(teachers.userId, user.id))
    .leftJoin(
      attendanceRecords,
      and(
        eq(attendanceRecords.classSessionId, classSessions.id),
        eq(attendanceRecords.studentId, studentRecord.id),
      ),
    )
    .where(eq(classSessions.classId, classId))
    .orderBy(desc(classSessions.sessionDate), desc(classSessions.createdAt));

  return rows.map(mapToStudentAttendanceHistoryItemDTO);
}

export async function getTeacherAttendanceSessionDialogData(
  classId: string,
  sessionId: string,
  _userId: string,
): Promise<AttendanceDialogDataDTO | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`class-attendance-session:${sessionId}`);
  const classAccessContext = await getClassAccessContext(classId);
  if (!classAccessContext) return null;

  const session = await db.query.classSessions.findFirst({
    where: and(
      eq(classSessions.id, sessionId),
      eq(classSessions.classId, classAccessContext.classId),
    ),
  });
  if (!session) return null;

  const roster = await db
    .select({
      studentId: students.id,
      studentName: user.name,
      status: attendanceRecords.status,
      source: attendanceRecords.source,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(user, eq(students.userId, user.id))
    .leftJoin(
      attendanceRecords,
      and(
        eq(attendanceRecords.studentId, students.id),
        eq(attendanceRecords.classSessionId, session.id),
      ),
    )
    .where(eq(enrollments.classId, classAccessContext.classId))
    .orderBy(user.name);

  const studentStates: AttendanceStudentStateDTO[] = roster.map(mapToAttendanceStudentStateDTO);

  const totalStudents = studentStates.length;
  const presentCount = studentStates.filter((student) => student.status === "present").length;
  const scannedCount = studentStates.filter(
    (student) => student.status === "present" && student.source === "qr",
  ).length;
  const manualPresentCount = studentStates.filter(
    (student) => student.status === "present" && student.source === "manual",
  ).length;

  const activeToken = await db.query.attendanceQrTokens.findFirst({
    where: and(
      eq(attendanceQrTokens.classSessionId, session.id),
      isNull(attendanceQrTokens.revokedAt),
      gt(attendanceQrTokens.expiresAt, new Date()),
    ),
    orderBy: [desc(attendanceQrTokens.createdAt)],
  });

  const summary = mapToAttendanceSessionSummaryDTO({
    id: session.id,
    classId: session.classId,
    sessionDate: session.sessionDate,
    title: session.title,
    startTime: session.startTime,
    endTime: session.endTime,
    status: session.status,
    totalStudents,
    presentCount,
    absentCount: Math.max(totalStudents - presentCount, 0),
  });

  const qrToken = activeToken?.token ?? null;

  return {
    session: summary,
    scannedCount,
    manualPresentCount,
    students: studentStates,
    scanPath: qrToken ? `/student/attendance/scan/${qrToken}` : "",
    qrExpiresAt: activeToken?.expiresAt ?? null,
    qrToken,
  };
}

export async function resolveOrCreateAttendanceSession(
  classId: string,
  requestedSessionId: string | undefined,
  _userId: string,
  _role?: string | null,
): Promise<AttendanceSessionResolutionDTO | null> {
  const classAccessContext = await getClassAccessContext(classId);
  if (!classAccessContext) return null;

  if (requestedSessionId) {
    const existingSession = await db.query.classSessions.findFirst({
      where: and(
        eq(classSessions.id, requestedSessionId),
        eq(classSessions.classId, classAccessContext.classId),
      ),
    });

    if (!existingSession) {
      return null;
    }

    return mapToAttendanceSessionResolutionDTO({
      sessionId: existingSession.id,
      classId: classAccessContext.classId,
      teacherId: classAccessContext.teacherId,
    });
  }

  const [{ todayDate }] = await db
    .select({
      todayDate: sql<string>`to_char(current_date, 'YYYY-MM-DD')`,
    })
    .from(sql`(select 1) as _clock`);

  const todaySession = await db.query.classSessions.findFirst({
    where: and(
      eq(classSessions.classId, classAccessContext.classId),
      eq(classSessions.sessionDate, todayDate),
    ),
  });

  if (todaySession) {
    return mapToAttendanceSessionResolutionDTO({
      sessionId: todaySession.id,
      classId: classAccessContext.classId,
      teacherId: classAccessContext.teacherId,
    });
  }

  const [{ value: sessionCount }] = await db
    .select({ value: count() })
    .from(classSessions)
    .where(eq(classSessions.classId, classAccessContext.classId));

  const [createdSession] = await db
    .insert(classSessions)
    .values({
      classId: classAccessContext.classId,
      sessionDate: todayDate,
      title: `Session ${sessionCount + 1}`,
      status: "completed",
    })
    .onConflictDoNothing({
      target: [classSessions.classId, classSessions.sessionDate],
    })
    .returning({ id: classSessions.id, classId: classSessions.classId });

  if (createdSession) {
    return mapToAttendanceSessionResolutionDTO({
      sessionId: createdSession.id,
      classId: createdSession.classId,
      teacherId: classAccessContext.teacherId,
    });
  }

  const conflictSession = await db.query.classSessions.findFirst({
    where: and(
      eq(classSessions.classId, classAccessContext.classId),
      eq(classSessions.sessionDate, todayDate),
    ),
  });

  if (!conflictSession) {
    return null;
  }

  return mapToAttendanceSessionResolutionDTO({
    sessionId: conflictSession.id,
    classId: conflictSession.classId,
    teacherId: classAccessContext.teacherId,
  });
}

export async function getAttendanceRecordUpdateContext(params: {
  classId: string;
  sessionId: string;
  studentId: string;
}): Promise<AttendanceRecordUpdateContextDTO | null> {
  const [context] = await db
    .select({
      classId: classSessions.classId,
      sessionId: classSessions.id,
      enrolledStudentId: enrollments.studentId,
    })
    .from(classSessions)
    .leftJoin(
      enrollments,
      and(
        eq(enrollments.classId, classSessions.classId),
        eq(enrollments.studentId, params.studentId),
      ),
    )
    .where(and(eq(classSessions.id, params.sessionId), eq(classSessions.classId, params.classId)))
    .limit(1);

  if (!context) return null;

  if (!context.enrolledStudentId) {
    return null;
  }

  return mapToAttendanceRecordUpdateContextDTO({
    classId: context.classId,
    sessionId: context.sessionId,
  });
}

export async function getStudentQrCheckInContextByToken(
  token: string,
  userId: string,
): Promise<StudentQrCheckInContextDTO | null> {
  const [context] = await db
    .select({
      sessionId: classSessions.id,
      classId: classSessions.classId,
      studentId: students.id,
      enrolledStudentId: enrollments.studentId,
      existingSource: attendanceRecords.source,
    })
    .from(attendanceQrTokens)
    .innerJoin(classSessions, eq(classSessions.id, attendanceQrTokens.classSessionId))
    .leftJoin(students, eq(students.userId, userId))
    .leftJoin(
      enrollments,
      and(eq(enrollments.classId, classSessions.classId), eq(enrollments.studentId, students.id)),
    )
    .leftJoin(
      attendanceRecords,
      and(
        eq(attendanceRecords.classSessionId, classSessions.id),
        eq(attendanceRecords.studentId, students.id),
      ),
    )
    .where(
      and(
        eq(attendanceQrTokens.token, token),
        isNull(attendanceQrTokens.revokedAt),
        gt(attendanceQrTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!context) return null;
  return mapToStudentQrCheckInContextDTO(context);
}
