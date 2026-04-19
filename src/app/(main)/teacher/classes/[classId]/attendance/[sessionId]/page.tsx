import { format } from "date-fns";
import { ArrowLeft, CalendarDays, CheckCircle2, Users, XCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { TeacherClassTabs } from "@/components/layout/teacher-class-tabs";
import { Button } from "@/components/ui/button";
import { AttendanceStudentStatusTable } from "@/features/attendance/components/attendance-student-status-table";
import { getTeacherAttendanceSessionDialogData } from "@/features/attendance/server/dal";
import { getSession } from "@/features/auth/server/utils";
import { getTeacherOwnedClassById } from "@/features/classes/server/dal";

interface AttendanceSessionDetailPageProps {
  params: Promise<{ classId: string; sessionId: string }>;
}

function formatSessionDate(sessionDate: string): string {
  const [year, month, day] = sessionDate.split("-").map(Number);
  return format(new Date(year, month - 1, day), "EEE, MMM d, yyyy");
}

export default function AttendanceSessionDetailPage(props: AttendanceSessionDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pt-28 pb-16">
          <div className="h-5 w-44 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="h-9 w-72 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
          </div>
          <div className="h-10 w-full rounded-xl bg-gray-200 dark:bg-zinc-800" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
          </div>
          <div className="h-40 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
        </div>
      }
    >
      <AttendanceSessionDetailContent params={props.params} />
    </Suspense>
  );
}

async function AttendanceSessionDetailContent(props: AttendanceSessionDetailPageProps) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated: sign in to view your classes");
  }

  const { classId, sessionId } = await props.params;

  const classRecord = await getTeacherOwnedClassById(classId, session.user.id);
  if (!classRecord) notFound();

  const details = await getTeacherAttendanceSessionDialogData(classId, sessionId, session.user.id);
  if (!details) notFound();

  return (
    <PageShell
      portalLabel="Teacher Portal"
      breadcrumb="Attendance Session"
      title={formatSessionDate(details.session.sessionDate)}
      stats={[
        { icon: CalendarDays, label: details.session.title || "Attendance Session" },
        { icon: Users, label: `${details.session.totalStudents} Enrolled` },
      ]}
      tabs={<TeacherClassTabs classId={classId} activeTab="attendance" />}
      action={
        <Button asChild variant="outline">
          <Link href={`/teacher/classes/${classId}/attendance`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Attendance List
          </Link>
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard label="Total Enrolled" value={details.session.totalStudents} icon={Users} />
          <SummaryCard
            label="Present"
            value={details.session.presentCount}
            icon={CheckCircle2}
            tone="green"
          />
          <SummaryCard
            label="Absent"
            value={details.session.absentCount}
            icon={XCircle}
            tone="red"
          />
        </div>

        <AttendanceStudentStatusTable
          classId={classId}
          sessionId={sessionId}
          students={details.students}
        />
      </div>
    </PageShell>
  );
}

interface SummaryCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "green" | "red";
}

function SummaryCard({ label, value, icon: Icon, tone = "default" }: SummaryCardProps) {
  const valueClass =
    tone === "green"
      ? "text-emerald-700"
      : tone === "red"
        ? "text-red-700"
        : "text-[var(--admin-title)]";

  return (
    <article className="rounded-2xl border border-[var(--admin-border)] bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold tracking-wide text-[var(--admin-text-muted)] uppercase">
        {label}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <p className={`text-3xl font-bold ${valueClass}`}>{value}</p>
        <Icon className={`h-5 w-5 ${valueClass}`} />
      </div>
    </article>
  );
}
