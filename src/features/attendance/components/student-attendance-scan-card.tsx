"use client";

import { CheckCircle2, QrCode, XCircle } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { studentCheckInWithQr } from "@/features/attendance/server/actions";

interface StudentAttendanceScanCardProps {
  token: string;
  initiallyCheckedIn?: boolean;
}

export function StudentAttendanceScanCard({
  token,
  initiallyCheckedIn = false,
}: StudentAttendanceScanCardProps) {
  const [status, setStatus] = useState<"idle" | "success" | "error">(
    initiallyCheckedIn ? "success" : "idle",
  );
  const [message, setMessage] = useState(
    initiallyCheckedIn
      ? "Attendance is already recorded for this session."
      : "Confirm attendance check-in for this class session.",
  );

  const checkInAction = useAction(studentCheckInWithQr, {
    onSuccess: ({ data }) => {
      setStatus("success");
      setMessage(
        data?.alreadyCheckedIn
          ? "Attendance is already recorded for this session."
          : "Attendance recorded successfully.",
      );
    },
    onError: ({ error }) => {
      setStatus("error");
      setMessage(error.serverError || "Failed to check in with this QR code.");
    },
  });

  function handleCheckIn() {
    checkInAction.execute({ token });
  }

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-[var(--admin-border)] bg-white p-8 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <QrCode className="h-5 w-5 text-[var(--admin-primary)]" />
        <h1 className="text-xl font-bold text-[var(--admin-title)]">QR Attendance Check-In</h1>
      </div>

      <p className="text-sm text-[var(--admin-text-muted)]">{message}</p>

      {status === "success" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Check-in complete
        </div>
      )}

      {status === "error" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700">
          <XCircle className="h-4 w-4" />
          Check-in failed
        </div>
      )}

      <div className="mt-6">
        <Button
          onClick={handleCheckIn}
          disabled={checkInAction.isExecuting || status === "success"}
        >
          {checkInAction.isExecuting ? "Checking in..." : "Check In"}
        </Button>
      </div>
    </div>
  );
}
