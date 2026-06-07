"use client";

import { useTransition } from "react";
import { Select } from "@/components/ui/select";
import { JOB_STATUSES, titleCase, type JobStatus } from "@/lib/constants";
import { updateJobStatus } from "@/app/(app)/jobs/actions";

export function StatusSelect({
  jobId,
  status,
}: {
  jobId: string;
  status: JobStatus;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      defaultValue={status}
      disabled={pending}
      className="h-9 w-auto"
      onChange={(e) => {
        const next = e.target.value as JobStatus;
        startTransition(() => updateJobStatus(jobId, next));
      }}
    >
      {JOB_STATUSES.map((s) => (
        <option key={s} value={s}>{titleCase(s)}</option>
      ))}
    </Select>
  );
}
