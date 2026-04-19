"use client";

import { format } from "date-fns";
import { Check, QrCode, RefreshCcw, X } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  generateAttendanceQr,
  toggleStudentAttendance,
} from "@/features/attendance/server/actions";
import { AttendanceDialogDataDTO, AttendanceStatus } from "@/features/attendance/server/dto";

interface MarkAttendanceDialogProps {
  classId: string;
  sessionId?: string;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline";
  triggerClassName?: string;
}

interface SessionDialogState {
  classId: string;
  sessionId: string;
  token: string;
  expiresAt: Date;
}

interface OptimisticStudentAttendanceState {
  status: AttendanceStatus;
  source: "qr" | "manual";
}

export function MarkAttendanceDialog({
  classId,
  sessionId,
  triggerLabel = "Mark Attendance",
  triggerVariant = "default",
  triggerClassName,
}: MarkAttendanceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<AttendanceDialogDataDTO | null>(null);
  const [sessionState, setSessionState] = useState<SessionDialogState | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [optimisticStatusByStudentId, setOptimisticStatusByStudentId] = useState<
    Record<string, OptimisticStudentAttendanceState>
  >({});
  const [pendingStudentIds, setPendingStudentIds] = useState<Record<string, true>>({});

  const generateStartAction = useAction(generateAttendanceQr, {
    onSuccess: ({ data: result }) => {
      if (!result?.sessionId || !result?.token || !result?.expiresAt || !result.dialogData) {
        toast.error("Failed to prepare attendance");
        return;
      }

      setSessionState({
        classId,
        sessionId: result.sessionId,
        token: result.token,
        expiresAt: new Date(result.expiresAt),
      });
      setData(result.dialogData);
      setOptimisticStatusByStudentId({});
      setPendingStudentIds({});
      router.refresh();
    },
    onError: ({ error }) => {
      setOpen(false);
      toast.error(error.serverError || "Failed to prepare attendance");
    },
  });

  const regenerateAction = useAction(generateAttendanceQr, {
    onSuccess: ({ data: result }) => {
      if (!result || !result.dialogData) {
        toast.error("Failed to regenerate QR code");
        return;
      }

      setSessionState((previous) => ({
        classId: previous?.classId ?? classId,
        sessionId: result.sessionId,
        token: result.token,
        expiresAt: new Date(result.expiresAt),
      }));
      setData(result.dialogData);
      setOptimisticStatusByStudentId({});
      setPendingStudentIds({});
      toast.success("Generated new QR code");
      router.refresh();
    },
    onError: ({ error }) => {
      toast.error(error.serverError || "Failed to regenerate QR code");
    },
  });

  const toggleAction = useAction(toggleStudentAttendance, {
    onSuccess: () => {
      setPendingStudentIds({});
      router.refresh();
    },
    onError: ({ error }) => {
      setOptimisticStatusByStudentId({});
      setPendingStudentIds({});
      toast.error(error.serverError || "Failed to update attendance");
    },
  });

  function handleTriggerClick() {
    setData(null);
    setOptimisticStatusByStudentId({});
    setPendingStudentIds({});
    setOpen(true);
    generateStartAction.execute({ classId, sessionId });
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
  }

  function handleRegenerateQrClick() {
    if (!sessionState) return;
    regenerateAction.execute({ classId, sessionId: sessionState.sessionId });
  }

  function handleMarkStudent(studentId: string, status: AttendanceStatus) {
    if (!sessionState) return;

    setOptimisticStatusByStudentId((previous) => ({
      ...previous,
      [studentId]: {
        status,
        source: "manual",
      },
    }));
    setPendingStudentIds((previous) => ({
      ...previous,
      [studentId]: true,
    }));

    toggleAction.execute({
      classId,
      sessionId: sessionState.sessionId,
      studentId,
      status,
    });
  }

  const resolvedData = useMemo(() => {
    if (!data || !sessionState) return null;
    const students = data.students.map((student) => ({
      ...student,
      status: optimisticStatusByStudentId[student.studentId]?.status ?? student.status,
      source: optimisticStatusByStudentId[student.studentId]?.source ?? student.source,
    }));
    const scannedCount = students.filter(
      (student) => student.status === "present" && student.source === "qr",
    ).length;
    const manualPresentCount = students.filter(
      (student) => student.status === "present" && student.source === "manual",
    ).length;
    const presentCount = students.filter((student) => student.status === "present").length;

    return {
      ...data,
      session: {
        ...data.session,
        presentCount,
        absentCount: Math.max(data.session.totalStudents - presentCount, 0),
      },
      scannedCount,
      manualPresentCount,
      students,
      scanPath: `/student/attendance/scan/${sessionState.token}`,
      qrExpiresAt: sessionState.expiresAt,
      qrToken: sessionState.token,
    };
  }, [data, optimisticStatusByStudentId, sessionState]);

  const scanUrl = useMemo(() => {
    if (!resolvedData?.scanPath) return "";
    if (typeof window === "undefined") return resolvedData.scanPath;
    return `${window.location.origin}${resolvedData.scanPath}`;
  }, [resolvedData]);

  useEffect(() => {
    let isCancelled = false;

    async function generateQrDataUrl() {
      if (!scanUrl) {
        setQrDataUrl("");
        return;
      }

      try {
        const { toDataURL } = await import("qrcode");
        const dataUrl = await toDataURL(scanUrl, { width: 220, margin: 1 });
        if (!isCancelled) {
          setQrDataUrl(dataUrl);
        }
      } catch {
        if (!isCancelled) {
          setQrDataUrl("");
        }
      }
    }

    generateQrDataUrl();

    return () => {
      isCancelled = true;
    };
  }, [scanUrl]);

  return (
    <>
      <Button
        onClick={handleTriggerClick}
        variant={triggerVariant}
        className={triggerClassName}
        disabled={generateStartAction.isExecuting}
      >
        <QrCode className="h-4 w-4" />
        {generateStartAction.isExecuting ? "Preparing..." : triggerLabel}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <span className="hidden" />
        </DialogTrigger>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Mark Attendance</DialogTitle>
          </DialogHeader>

          {!resolvedData ? (
            <div className="animate-pulse space-y-4 py-2">
              <div className="rounded-2xl border border-[var(--admin-border)] p-4">
                <div className="mx-auto h-52 w-52 rounded-xl bg-gray-200 dark:bg-zinc-800" />
                <div className="mt-3 h-3 w-full rounded-md bg-gray-200 dark:bg-zinc-800" />
                <div className="mt-2 h-3 w-2/3 rounded-md bg-gray-200 dark:bg-zinc-800" />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="h-16 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
                <div className="h-16 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
                <div className="h-16 rounded-2xl bg-gray-200 dark:bg-zinc-800" />
              </div>

              <div className="space-y-2">
                <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
                <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
                <div className="h-14 rounded-xl bg-gray-200 dark:bg-zinc-800" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className="rounded-2xl border border-[var(--admin-border)] p-4">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Attendance QR Code" className="mx-auto h-52 w-52" />
                  ) : (
                    <div className="flex h-52 items-center justify-center text-sm text-[var(--admin-text-muted)]">
                      QR unavailable
                    </div>
                  )}
                  <p className="mt-3 text-xs break-all text-[var(--admin-text-muted)]">
                    {scanUrl || "No scan URL"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
                    Expires: {format(new Date(resolvedData.qrExpiresAt ?? new Date()), "PPpp")}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <SummaryCard label="Scanned" value={resolvedData.scannedCount} tone="green" />
                    <SummaryCard
                      label="Manually Present"
                      value={resolvedData.manualPresentCount}
                      tone="slate"
                    />
                    <SummaryCard
                      label="Total Students"
                      value={resolvedData.session.totalStudents}
                    />
                  </div>

                  <div className="max-h-72 overflow-y-auto">
                    {resolvedData.students.map((student) => (
                      <div
                        key={student.studentId}
                        className="mb-2 flex items-center justify-between rounded-xl border border-[var(--admin-border)] p-3 last:mb-0"
                      >
                        <div>
                          <p className="font-semibold text-[var(--admin-title)]">
                            {student.studentName}
                          </p>
                          <div className="mt-1">
                            {student.source ? (
                              <Badge variant="outline">
                                {student.source === "qr" ? "Scanned" : "Manual"}
                              </Badge>
                            ) : (
                              <Badge variant="outline">Not marked</Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant={student.status === "present" ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleMarkStudent(student.studentId, "present")}
                            disabled={!!pendingStudentIds[student.studentId]}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Present
                          </Button>
                          <Button
                            type="button"
                            variant={student.status === "absent" ? "destructive" : "outline"}
                            size="sm"
                            onClick={() => handleMarkStudent(student.studentId, "absent")}
                            disabled={!!pendingStudentIds[student.studentId]}
                          >
                            <X className="h-3.5 w-3.5" />
                            Absent
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleOpenChange.bind(null, false)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="default"
                  onClick={handleRegenerateQrClick}
                  disabled={regenerateAction.isExecuting}
                >
                  <RefreshCcw className="h-4 w-4" />
                  {regenerateAction.isExecuting ? "Regenerating..." : "Generate New QR"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

interface SummaryCardProps {
  label: string;
  value: number;
  tone?: "default" | "green" | "slate";
}

function SummaryCard({ label, value, tone = "default" }: SummaryCardProps) {
  const toneClasses =
    tone === "green"
      ? "text-emerald-700"
      : tone === "slate"
        ? "text-slate-700"
        : "text-[var(--admin-title)]";

  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3">
      <p className="text-xs font-semibold tracking-wide text-[var(--admin-text-muted)] uppercase">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold ${toneClasses}`}>{value}</p>
    </div>
  );
}
