import { CalendarDays, FileText, Video } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { StudentClassTabs } from "@/components/layout/student-class-tabs";
import { getSession } from "@/features/auth/server/utils";
import { getStudentEnrolledClassById } from "@/features/enrollments/server/dal";
import { StudentMaterialList } from "@/features/materials/components/student-material-list";
import { getStudentClassMaterials } from "@/features/materials/server/dal";
import { parseStudentMaterialsQueryParams } from "@/features/materials/types";

interface StudentClassMaterialsPageProps {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ q?: string; filter?: string; type?: string; sort?: string }>;
}

export default function StudentClassMaterialsPage(props: StudentClassMaterialsPageProps) {
  return (
    <Suspense fallback={<MaterialsPageSkeleton />}>
      <StudentClassMaterialsContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

function MaterialsPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pt-28 pb-16">
      <div className="h-5 w-40 rounded-md bg-gray-200 dark:bg-zinc-800" />
      <div className="h-9 w-64 rounded-md bg-gray-200 dark:bg-zinc-800" />
      <div className="grid gap-3 md:grid-cols-3">
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
        <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
      </div>
      <div className="h-10 w-full rounded-xl bg-gray-200 dark:bg-zinc-800" />
      <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
      <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
    </div>
  );
}

async function StudentClassMaterialsContent(props: StudentClassMaterialsPageProps) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated: sign in to view your classes");
  }

  const [{ classId }, resolvedSearchParams] = await Promise.all([props.params, props.searchParams]);

  const classRecord = await getStudentEnrolledClassById(session.user.id, classId);
  if (!classRecord) notFound();

  const query = parseStudentMaterialsQueryParams(resolvedSearchParams);
  const materials = await getStudentClassMaterials(classId, session.user.id, query);

  return (
    <PageShell
      portalLabel="Student Portal"
      breadcrumb="Class Materials"
      title="Class Materials"
      stats={[
        { icon: FileText, label: "Learning Resources" },
        { icon: CalendarDays, label: "Class Schedule" },
        { icon: Video, label: "Instructor Workspace" },
      ]}
      tabs={<StudentClassTabs params={props.params} activeTab="materials" />}
    >
      <Suspense
        fallback={
          <div className="animate-pulse space-y-3">
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
          </div>
        }
      >
        <StudentMaterialList materials={materials} query={query} />
      </Suspense>
    </PageShell>
  );
}
