import { z } from "zod";

export const attendanceStatusSchema = z.enum(["present", "absent"]);
export const attendanceSourceSchema = z.enum(["qr", "manual"]);
export const classSessionStatusSchema = z.enum(["scheduled", "completed"]);

export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;
export type AttendanceSource = z.infer<typeof attendanceSourceSchema>;
export type ClassSessionStatus = z.infer<typeof classSessionStatusSchema>;

export const attendanceSessionSummaryDTOSchema = z.object({
  id: z.string(),
  classId: z.string(),
  sessionDate: z.string(),
  title: z.string().nullable(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  status: classSessionStatusSchema,
  totalStudents: z.number().int().nonnegative(),
  presentCount: z.number().int().nonnegative(),
  absentCount: z.number().int().nonnegative(),
  attendanceRate: z.number().int().nonnegative(),
});

export type AttendanceSessionSummaryDTO = z.infer<typeof attendanceSessionSummaryDTOSchema>;

export const attendanceStudentStateDTOSchema = z.object({
  studentId: z.string(),
  studentName: z.string(),
  status: attendanceStatusSchema,
  source: attendanceSourceSchema.nullable(),
});

export type AttendanceStudentStateDTO = z.infer<typeof attendanceStudentStateDTOSchema>;

export const attendanceDialogDataDTOSchema = z.object({
  session: attendanceSessionSummaryDTOSchema,
  scannedCount: z.number().int().nonnegative(),
  manualPresentCount: z.number().int().nonnegative(),
  students: z.array(attendanceStudentStateDTOSchema),
  scanPath: z.string(),
  qrExpiresAt: z.date().nullable(),
  qrToken: z.string().nullable(),
});

export type AttendanceDialogDataDTO = z.infer<typeof attendanceDialogDataDTOSchema>;

export const attendanceSessionResolutionDTOSchema = z.object({
  sessionId: z.string(),
  classId: z.string(),
  teacherId: z.string().nullable(),
});

export type AttendanceSessionResolutionDTO = z.infer<typeof attendanceSessionResolutionDTOSchema>;

export function mapToAttendanceSessionResolutionDTO(data: {
  sessionId: string;
  classId: string;
  teacherId: string | null;
}): AttendanceSessionResolutionDTO {
  return {
    sessionId: data.sessionId,
    classId: data.classId,
    teacherId: data.teacherId,
  };
}

export const attendanceRecordUpdateContextDTOSchema = z.object({
  classId: z.string(),
  sessionId: z.string(),
});

export type AttendanceRecordUpdateContextDTO = z.infer<
  typeof attendanceRecordUpdateContextDTOSchema
>;

export function mapToAttendanceRecordUpdateContextDTO(data: {
  classId: string;
  sessionId: string;
}): AttendanceRecordUpdateContextDTO {
  return {
    classId: data.classId,
    sessionId: data.sessionId,
  };
}

export const studentQrCheckInContextDTOSchema = z.object({
  sessionId: z.string(),
  classId: z.string(),
  studentId: z.string().nullable(),
  enrolledStudentId: z.string().nullable(),
  existingSource: attendanceSourceSchema.nullable(),
});

export type StudentQrCheckInContextDTO = z.infer<typeof studentQrCheckInContextDTOSchema>;

export function mapToStudentQrCheckInContextDTO(data: {
  sessionId: string;
  classId: string;
  studentId: string | null;
  enrolledStudentId: string | null;
  existingSource: string | null;
}): StudentQrCheckInContextDTO {
  const normalizedSource =
    data.existingSource === "qr" || data.existingSource === "manual" ? data.existingSource : null;

  return {
    sessionId: data.sessionId,
    classId: data.classId,
    studentId: data.studentId,
    enrolledStudentId: data.enrolledStudentId,
    existingSource: normalizedSource,
  };
}

export const studentAttendanceHistoryItemDTOSchema = z.object({
  sessionId: z.string(),
  classId: z.string(),
  sessionDate: z.string(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  instructorName: z.string(),
  status: attendanceStatusSchema,
});

export type StudentAttendanceHistoryItemDTO = z.infer<typeof studentAttendanceHistoryItemDTOSchema>;

interface RawAttendanceSession {
  id: string;
  classId: string;
  sessionDate: string;
  title: string | null;
  startTime: string | null;
  endTime: string | null;
  status: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
}

export function mapToAttendanceSessionSummaryDTO(
  data: RawAttendanceSession,
): AttendanceSessionSummaryDTO {
  const totalStudents = Math.max(0, data.totalStudents);
  const presentCount = Math.max(0, data.presentCount);
  const absentCount = Math.max(0, data.absentCount);

  return {
    id: data.id,
    classId: data.classId,
    sessionDate: data.sessionDate,
    title: data.title,
    startTime: data.startTime,
    endTime: data.endTime,
    status: data.status === "scheduled" ? "scheduled" : "completed",
    totalStudents,
    presentCount,
    absentCount,
    attendanceRate: totalStudents === 0 ? 0 : Math.round((presentCount / totalStudents) * 100),
  };
}

interface RawAttendanceStudent {
  studentId: string;
  studentName: string | null;
  status: string | null;
  source: string | null;
}

export function mapToAttendanceStudentStateDTO(
  data: RawAttendanceStudent,
): AttendanceStudentStateDTO {
  const normalizedStatus = data.status === "present" ? "present" : "absent";
  const normalizedSource = data.source === "qr" || data.source === "manual" ? data.source : null;

  return {
    studentId: data.studentId,
    studentName: data.studentName ?? "Unknown Student",
    status: normalizedStatus,
    source: normalizedSource,
  };
}

interface RawStudentAttendanceHistoryItem {
  sessionId: string;
  classId: string;
  sessionDate: string;
  startTime: string | null;
  endTime: string | null;
  instructorName: string | null;
  status: string | null;
}

export function mapToStudentAttendanceHistoryItemDTO(
  data: RawStudentAttendanceHistoryItem,
): StudentAttendanceHistoryItemDTO {
  return {
    sessionId: data.sessionId,
    classId: data.classId,
    sessionDate: data.sessionDate,
    startTime: data.startTime,
    endTime: data.endTime,
    instructorName: data.instructorName ?? "Instructor",
    status: data.status === "present" ? "present" : "absent",
  };
}
