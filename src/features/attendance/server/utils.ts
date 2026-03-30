import { revalidateTag } from "next/cache";

export function assertTeacherOrAdminRole(role?: string | null) {
  if (role !== "teacher" && role !== "admin") {
    throw new Error("Unauthorized: Only teachers or admins can manage attendance");
  }
}

export function assertStudentRole(role?: string | null) {
  if (role !== "student") {
    throw new Error("Unauthorized: Only students can check in with QR");
  }
}

export function revalidateAttendanceTags(classId: string, sessionId: string) {
  revalidateTag(`class-attendance-sessions:${classId}`, "max");
  revalidateTag(`class-attendance-session:${sessionId}`, "max");
}
