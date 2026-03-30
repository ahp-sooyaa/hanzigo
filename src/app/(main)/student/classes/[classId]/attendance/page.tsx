import { CalendarDays, ClipboardCheck, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { StudentClassTabs } from "@/components/layout/student-class-tabs";
import { StudentAttendanceHistoryList } from "@/features/attendance/components/student-attendance-history-list";
import { getStudentAttendanceHistory } from "@/features/attendance/server/dal";
import { getSession } from "@/features/auth/server/utils";
import { getStudentEnrolledClassById } from "@/features/enrollments/server/dal";

interface StudentClassAttendancePageProps {
  params: Promise<{ classId: string }>;
}

export default function StudentClassAttendancePage(props: StudentClassAttendancePageProps) {
  return (
    <Suspense fallback={<AttendancePageSkeleton />}>
      <StudentClassAttendanceContent params={props.params} />
    </Suspense>
  );
}

function AttendancePageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 pt-28 pb-16">
      <div className="h-5 w-40 rounded-md bg-gray-200 dark:bg-zinc-800" />
      <div className="mt-3 h-9 w-64 rounded-md bg-gray-200 dark:bg-zinc-800" />

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
      </div>

      <div className="mt-6 h-10 w-full rounded-xl bg-gray-200 dark:bg-zinc-800" />

      <div className="mt-6 space-y-3">
        <div className="h-20 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-20 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-20 rounded-xl bg-gray-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}

async function StudentClassAttendanceContent(props: StudentClassAttendancePageProps) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated: sign in to view your classes");
  }

  const { classId } = await props.params;
  const classRecord = await getStudentEnrolledClassById(session.user.id, classId);
  if (!classRecord) notFound();

  const attendanceHistory = await getStudentAttendanceHistory(classId, session.user.id);
  const latestSession = attendanceHistory[0];
  const timeRange =
    latestSession?.startTime && latestSession?.endTime
      ? `${latestSession.startTime} - ${latestSession.endTime}`
      : "Class Schedule";

  return (
    <PageShell
      portalLabel="Dashboard"
      breadcrumb={classRecord.name}
      title={classRecord.name}
      stats={[
        { icon: ClipboardCheck, label: classRecord.description ?? "Enrolled Class" },
        { icon: CalendarDays, label: timeRange },
        { icon: UserRound, label: classRecord.teacherName ?? "Instructor" },
      ]}
      tabs={<StudentClassTabs params={props.params} activeTab="attendance" />}
    >
      <StudentAttendanceHistoryList sessions={attendanceHistory} />
    </PageShell>
  );
}
