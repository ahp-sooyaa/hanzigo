import { format } from "date-fns";
import { DataEmptyState, DataListShell, DataTableCard } from "@/components/layout/data-list";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StudentAttendanceHistoryItemDTO } from "@/features/attendance/server/dto";

interface StudentAttendanceHistoryListProps {
  sessions: StudentAttendanceHistoryItemDTO[];
}

function getSessionDateParts(sessionDate: string) {
  const [year, month, day] = sessionDate.split("-").map(Number);
  const parsedDate = new Date(year, month - 1, day);

  return {
    month: format(parsedDate, "MMM").toUpperCase(),
    day: format(parsedDate, "d"),
    weekday: format(parsedDate, "EEEE"),
  };
}

function getTimeLabel(startTime: string | null, endTime: string | null) {
  if (!startTime || !endTime) {
    return "Time not set";
  }

  return `${startTime} - ${endTime}`;
}

export function StudentAttendanceHistoryList({ sessions }: StudentAttendanceHistoryListProps) {
  if (sessions.length === 0) {
    return (
      <DataEmptyState
        title="No attendance records yet"
        description="Your attendance history will appear here once class sessions are recorded."
      />
    );
  }

  const firstRecordIndex = 1;
  const lastRecordIndex = sessions.length;

  return (
    <DataListShell
      title="Attendance History"
      count={`Total ${sessions.length}`}
      countVariant="inline"
    >
      <DataTableCard className="rounded-[22px]">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb]">
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Date &amp; Time
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Status
              </TableHead>
              <TableHead className="h-auto px-6 py-4 text-right text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
                Instructor
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.map((session) => {
              const dateParts = getSessionDateParts(session.sessionDate);
              const timeLabel = getTimeLabel(session.startTime, session.endTime);
              const isPresent = session.status === "present";

              return (
                <TableRow key={session.sessionId} className="hover:bg-[#fcfdfd]">
                  <TableCell className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-12 flex-col items-center justify-center rounded-xl bg-[#f3f4f6]">
                        <span className="text-[11px] leading-none font-semibold tracking-wide text-[var(--admin-text-muted)]">
                          {dateParts.month}
                        </span>
                        <span className="mt-1 text-lg leading-none font-bold text-[var(--admin-title)]">
                          {dateParts.day}
                        </span>
                      </div>
                      <div>
                        <p className="text-base font-semibold text-[var(--admin-title)]">
                          {dateParts.weekday}
                        </p>
                        <p className="text-sm text-[var(--admin-text-muted)]">{timeLabel}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-5">
                    <span
                      className={
                        isPresent
                          ? "inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700"
                          : "inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700"
                      }
                    >
                      <span className="mr-2 text-xs">●</span>
                      {isPresent ? "Present" : "Absent"}
                    </span>
                  </TableCell>
                  <TableCell className="px-6 py-5 text-right text-base text-[var(--admin-text-main)]">
                    {session.instructorName}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between border-t border-[var(--admin-border)] px-6 py-4 text-sm text-[var(--admin-text-muted)]">
          <p>
            Showing {firstRecordIndex}-{lastRecordIndex} of {sessions.length} sessions
          </p>
          <div className="flex items-center gap-2">
            <span className="flex h-8 min-w-8 items-center justify-center rounded-lg border border-[var(--admin-border)] bg-[var(--admin-primary)] px-2 text-sm font-semibold text-white">
              1
            </span>
          </div>
        </div>
      </DataTableCard>
    </DataListShell>
  );
}
