import { BookOpen, CalendarDays, FileText, School } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { TeacherClassTabs } from "@/components/layout/teacher-class-tabs";
import { Button } from "@/components/ui/button";
import { TeacherClassOverviewFetched } from "@/features/classes/components/teacher-class-overview-fetched";

export default function TeacherClassOverviewPage(props: { params: Promise<{ classId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pt-28 pb-16">
          <div className="h-5 w-40 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="h-9 w-64 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="grid gap-3 md:grid-cols-3">
            <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
          </div>
          <div className="h-10 w-full rounded-xl bg-gray-200 dark:bg-zinc-800" />
          <div className="h-36 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
        </div>
      }
    >
      <TeacherClassOverviewContent params={props.params} />
    </Suspense>
  );
}

async function TeacherClassOverviewContent(props: { params: Promise<{ classId: string }> }) {
  const { classId } = await props.params;

  return (
    <PageShell
      portalLabel="Teacher Portal"
      breadcrumb="Class Overview"
      title="Class Overview"
      stats={[
        { icon: School, label: "Class Summary" },
        { icon: FileText, label: "Materials Snapshot" },
        { icon: CalendarDays, label: "Teacher Workspace" },
      ]}
      tabs={<TeacherClassTabs classId={classId} activeTab="overview" />}
      action={
        <Button asChild>
          <Link href={`/teacher/classes/${classId}/materials`}>
            <BookOpen className="h-4 w-4" />
            Go to Materials
          </Link>
        </Button>
      }
    >
      <Suspense
        fallback={<div className="h-36 animate-pulse rounded-2xl bg-gray-200 dark:bg-zinc-800" />}
      >
        <TeacherClassOverviewFetched classId={classId} />
      </Suspense>
    </PageShell>
  );
}
