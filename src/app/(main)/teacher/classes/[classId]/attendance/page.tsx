import { CalendarDays, CheckCircle2, ClipboardCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { TeacherClassTabs } from "@/components/layout/teacher-class-tabs";
import { AttendanceSessionList } from "@/features/attendance/components/attendance-session-list";
import { MarkAttendanceDialog } from "@/features/attendance/components/mark-attendance-dialog";
import { getTeacherAttendanceSessions } from "@/features/attendance/server/dal";
import { getSession } from "@/features/auth/server/utils";
import { getTeacherOwnedClassById } from "@/features/classes/server/dal";

interface TeacherClassAttendancePageProps {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ q?: string }>;
}

export default function TeacherClassAttendancePage(props: TeacherClassAttendancePageProps) {
  return (
    <Suspense fallback={<AttendancePageSkeleton />}>
      <TeacherClassAttendanceContent params={props.params} searchParams={props.searchParams} />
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

async function TeacherClassAttendanceContent(props: TeacherClassAttendancePageProps) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated: sign in to view your classes");
  }

  const [{ classId }, resolvedSearchParams] = await Promise.all([props.params, props.searchParams]);

  const classRecord = await getTeacherOwnedClassById(classId, session.user.id);
  if (!classRecord) notFound();

  const query = resolvedSearchParams.q?.trim() ?? "";
  const sessions = await getTeacherAttendanceSessions(classId, session.user.id, query);

  return (
    <PageShell
      portalLabel="Teacher Portal"
      breadcrumb="Attendance"
      title="Class Attendance"
      stats={[
        { icon: ClipboardCheck, label: classRecord.name },
        { icon: CalendarDays, label: `${sessions.length} Sessions` },
        { icon: CheckCircle2, label: "QR + Manual Tracking" },
      ]}
      tabs={<TeacherClassTabs classId={classId} activeTab="attendance" />}
      action={<MarkAttendanceDialog classId={classId} triggerLabel="Mark Attendance" />}
    >
      <AttendanceSessionList classId={classId} sessions={sessions} />
    </PageShell>
  );
}
