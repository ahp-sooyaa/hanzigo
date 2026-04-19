"use client";

import { Check, X } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTableCard } from "@/components/layout/data-list";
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
import { toggleStudentAttendance } from "@/features/attendance/server/actions";
import { AttendanceStatus, AttendanceStudentStateDTO } from "@/features/attendance/server/dto";

interface AttendanceStudentStatusTableProps {
  classId: string;
  sessionId: string;
  students: AttendanceStudentStateDTO[];
}

export function AttendanceStudentStatusTable({
  classId,
  sessionId,
  students,
}: AttendanceStudentStatusTableProps) {
  const router = useRouter();
  const [optimisticStatusByStudentId, setOptimisticStatusByStudentId] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [pendingStudentIds, setPendingStudentIds] = useState<Record<string, true>>({});

  const toggleAction = useAction(toggleStudentAttendance, {
    onSuccess: () => {
      setPendingStudentIds({});
      router.refresh();
    },
    onError: ({ error }) => {
      setOptimisticStatusByStudentId({});
      setPendingStudentIds({});
      toast.error(error.serverError || "Failed to update attendance");
      router.refresh();
    },
  });

  useEffect(() => {
    setOptimisticStatusByStudentId((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([studentId, status]) => {
          const current = students.find((student) => student.studentId === studentId);
          return current ? current.status !== status : false;
        }),
      ),
    );
  }, [students]);

  const mergedStudents = useMemo(() => {
    return students.map((student) => ({
      ...student,
      status: optimisticStatusByStudentId[student.studentId] ?? student.status,
    }));
  }, [optimisticStatusByStudentId, students]);

  function updateStudentStatus(studentId: string, status: AttendanceStatus) {
    setPendingStudentIds((prev) => ({
      ...prev,
      [studentId]: true,
    }));
    setOptimisticStatusByStudentId((prev) => ({
      ...prev,
      [studentId]: status,
    }));

    toggleAction.execute({
      classId,
      sessionId,
      studentId,
      status,
    });
  }

  return (
    <DataTableCard>
      <Table>
        <TableHeader>
          <TableRow className="bg-[#f9fafb] hover:bg-[#f9fafb]">
            <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
              Student Name
            </TableHead>
            <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
              Status
            </TableHead>
            <TableHead className="h-auto px-6 py-4 text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
              Source
            </TableHead>
            <TableHead className="h-auto px-6 py-4 text-right text-xs font-bold tracking-wide text-[var(--admin-text-muted)] uppercase">
              Update
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mergedStudents.map((student) => (
            <StudentStatusRow
              key={student.studentId}
              student={student}
              disabled={!!pendingStudentIds[student.studentId]}
              onUpdateStatus={updateStudentStatus}
            />
          ))}
        </TableBody>
      </Table>
    </DataTableCard>
  );
}

interface StudentStatusRowProps {
  student: AttendanceStudentStateDTO;
  disabled: boolean;
  onUpdateStatus: (studentId: string, status: AttendanceStatus) => void;
}

function StudentStatusRow({ student, disabled, onUpdateStatus }: StudentStatusRowProps) {
  function handleMarkPresent() {
    onUpdateStatus(student.studentId, "present");
  }

  function handleMarkAbsent() {
    onUpdateStatus(student.studentId, "absent");
  }

  return (
    <TableRow>
      <TableCell className="px-6 py-4 font-medium">{student.studentName}</TableCell>
      <TableCell className="px-6 py-4">
        <Badge
          className={
            student.status === "present"
              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
              : "bg-red-100 text-red-700 hover:bg-red-100"
          }
        >
          {student.status}
        </Badge>
      </TableCell>
      <TableCell className="px-6 py-4">
        {student.source ? (
          <Badge variant="outline">{student.source === "qr" ? "Scanned" : "Manual"}</Badge>
        ) : (
          <span className="text-sm text-[var(--admin-text-muted)]">Not marked</span>
        )}
      </TableCell>
      <TableCell className="px-6 py-4">
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant={student.status === "present" ? "default" : "outline"}
            disabled={disabled}
            onClick={handleMarkPresent}
          >
            <Check className="h-3.5 w-3.5" />
            Present
          </Button>
          <Button
            type="button"
            size="sm"
            variant={student.status === "absent" ? "destructive" : "outline"}
            disabled={disabled}
            onClick={handleMarkAbsent}
          >
            <X className="h-3.5 w-3.5" />
            Absent
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
