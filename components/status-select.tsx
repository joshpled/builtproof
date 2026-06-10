"use client";

import { useTransition } from "react";
import { Select } from "@/components/ui/select";
import { JOB_STATUSES, type JobStatus } from "@/lib/constants";
import { useDict } from "@/lib/i18n/client";
import { updateJobStatus } from "@/app/(app)/jobs/actions";

export function StatusSelect({
  jobId,
  status,
}: {
  jobId: string;
  status: JobStatus;
}) {
  const d = useDict();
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
        <option key={s} value={s}>{d.statuses.job[s]}</option>
      ))}
    </Select>
  );
}
