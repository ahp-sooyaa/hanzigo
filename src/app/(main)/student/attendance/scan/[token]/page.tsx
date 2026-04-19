import { Suspense } from "react";
import { StudentAttendanceScanCard } from "@/features/attendance/components/student-attendance-scan-card";
import { getStudentQrCheckInContextByToken } from "@/features/attendance/server/dal";
import { getSession } from "@/features/auth/server/utils";

interface StudentAttendanceScanPageProps {
  params: Promise<{ token: string }>;
}

export default function StudentAttendanceScanPage(props: StudentAttendanceScanPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pt-28 pb-16">
          <div className="h-5 w-44 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="h-9 w-56 rounded-md bg-gray-200 dark:bg-zinc-800" />
          <div className="h-72 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
        </div>
      }
    >
      <StudentAttendanceScanContent params={props.params} />
    </Suspense>
  );
}

async function StudentAttendanceScanContent(props: StudentAttendanceScanPageProps) {
  const session = await getSession();

  if (!session) {
    throw new Error("Unauthenticated: sign in to check in attendance");
  }

  if (session.user.role !== "student") {
    throw new Error("Unauthorized: only students can use attendance QR check-in");
  }

  const { token } = await props.params;
  const checkInContext = await getStudentQrCheckInContextByToken(token, session.user.id);
  const alreadyCheckedIn = Boolean(checkInContext?.existingSource);

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <StudentAttendanceScanCard token={token} initiallyCheckedIn={alreadyCheckedIn} />
    </main>
  );
}
