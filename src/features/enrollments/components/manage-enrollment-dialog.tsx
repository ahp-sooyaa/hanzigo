"use client";

import { BookOpen } from "lucide-react";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";

import type { ReactNode } from "react";

interface ManageEnrollmentDialogProps {
  children: ReactNode;
}

export function ManageEnrollmentDialog({ children }: ManageEnrollmentDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <BookOpen className="mr-2 h-4 w-4" />
          Enroll
        </Button>
      </DialogTrigger>
      {open && (
        <Suspense
          fallback={
            <div className="animate-pulse space-y-3 p-4">
              <div className="h-5 w-40 rounded-md bg-gray-200 dark:bg-zinc-800" />
              <div className="h-10 w-full rounded-md bg-gray-200 dark:bg-zinc-800" />
              <div className="h-10 w-full rounded-md bg-gray-200 dark:bg-zinc-800" />
            </div>
          }
        >
          {children}
        </Suspense>
      )}
    </Dialog>
  );
}
