import { format } from "date-fns";
import Link from "next/link";
import { DataEmptyState, DataListShell, DataTableCard } from "@/components/layout/data-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AttendanceSessionSummaryDTO } from "@/features/attendance/server/dto";

interface AttendanceSessionListProps {
  classId: string;
  sessions: AttendanceSessionSummaryDTO[];
}

function formatSessionDate(sessionDate: string): string {
  const [year, month, day] = sessionDate.split("-").map(Number);
  return format(new Date(year, month - 1, day), "EEE, MMM d, yyyy");
}

export function AttendanceSessionList({ classId, sessions }: AttendanceSessionListProps) {
  if (sessions.length === 0) {
    return (
      <DataEmptyState
        title="No attendance sessions yet"
        description="Click Mark Attendance to start the first attendance session for this class."
      />
    );
  }

  return (
    <DataListShell title="Class Sessions" count={sessions.length} countVariant="inline">
      <DataTableCard>
        <Table>
          <TableHeader>
            <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb]">
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Session Date & Info
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Status
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Time
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Attendance Summary
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-right text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.map((session) => {
              const formattedDate = formatSessionDate(session.sessionDate);
              const timeRange =
                session.startTime && session.endTime
                  ? `${session.startTime} - ${session.endTime}`
                  : "Time not set";
              const progressWidth = Math.max(0, Math.min(100, session.attendanceRate));

              return (
                <TableRow key={session.id} className="hover:bg-[#f9fafb]">
                  <TableCell className="px-6 py-4">
                    <p className="font-semibold text-[var(--admin-title)]">{formattedDate}</p>
                    <p className="text-sm text-[var(--admin-text-muted)]">
                      {session.title || "Attendance Session"}
                    </p>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <Badge
                      className={
                        session.status === "completed"
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                          : "bg-yellow-100 text-yellow-700 hover:bg-yellow-100"
                      }
                    >
                      {session.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-[var(--admin-text-main)]">
                    {timeRange}
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-[var(--admin-title)]">
                        {session.presentCount}/{session.totalStudents}
                      </p>
                      <div className="h-2 w-full max-w-[180px] rounded-full bg-[var(--admin-border)]">
                        <div
                          className="h-full rounded-full bg-[var(--admin-primary)]"
                          style={{ width: `${progressWidth}%` }}
                        />
                      </div>
                      <p className="text-xs text-[var(--admin-text-muted)]">
                        {session.attendanceRate}%
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/teacher/classes/${classId}/attendance/${session.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataTableCard>
    </DataListShell>
  );
}
