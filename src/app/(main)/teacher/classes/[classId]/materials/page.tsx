import { BookOpen, CalendarDays, FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { TeacherClassTabs } from "@/components/layout/teacher-class-tabs";
import { IfPermitted } from "@/features/auth/components/if-permitted";
import { getSession } from "@/features/auth/server/utils";
import { getTeacherOwnedClassById } from "@/features/classes/server/dal";
import { TeacherMaterialList } from "@/features/materials/components/teacher-material-list";
import { UploadMaterialDialog } from "@/features/materials/components/upload-material-dialog";
import { getTeacherClassMaterials } from "@/features/materials/server/dal";
import { parseTeacherMaterialsQueryParams } from "@/features/materials/types";

interface TeacherClassMaterialsPageProps {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ q?: string; filter?: string; type?: string; sort?: string }>;
}

export default function TeacherClassMaterialsPage(props: TeacherClassMaterialsPageProps) {
  return (
    <Suspense fallback={<MaterialsPageSkeleton />}>
      <TeacherClassMaterialsContent params={props.params} searchParams={props.searchParams} />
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

async function TeacherClassMaterialsContent(props: TeacherClassMaterialsPageProps) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthenticated: sign in to view your classes");
  }

  const [{ classId }, resolvedSearchParams] = await Promise.all([props.params, props.searchParams]);

  const classRecord = await getTeacherOwnedClassById(classId, session.user.id);
  if (!classRecord) notFound();

  const query = parseTeacherMaterialsQueryParams(resolvedSearchParams);

  const materials = await getTeacherClassMaterials(classId, session.user.id, query);

  return (
    <PageShell
      portalLabel="Teacher Portal"
      breadcrumb="Class Materials"
      title="Class Materials"
      stats={[
        { icon: BookOpen, label: "Materials Library" },
        { icon: FileText, label: "Teaching Resources" },
        { icon: CalendarDays, label: "Teacher Workspace" },
      ]}
      tabs={<TeacherClassTabs classId={classId} activeTab="materials" />}
      action={
        <IfPermitted resource="material" action="create">
          <UploadMaterialDialog classId={classId} />
        </IfPermitted>
      }
    >
      <Suspense
        fallback={
          <div className="animate-pulse space-y-3">
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
          </div>
        }
      >
        <TeacherMaterialList materials={materials} query={query} />
      </Suspense>
    </PageShell>
  );
}
