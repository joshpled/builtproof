"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { JOB_STATUSES, titleCase } from "@/lib/constants";

type Customer = { id: string; name: string };

export type JobValues = {
  customer_id?: string;
  title?: string | null;
  description?: string | null;
  status?: string;
  scheduled_date?: string | null;
};

export function JobForm({
  action,
  customers,
  values,
  defaultCustomerId,
  submitLabel = "Save job",
}: {
  action: (formData: FormData) => void;
  customers: Customer[];
  values?: JobValues;
  defaultCustomerId?: string;
  submitLabel?: string;
}) {
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="customer_id">Customer</Label>
        <Select
          id="customer_id"
          name="customer_id"
          required
          defaultValue={values?.customer_id ?? defaultCustomerId ?? ""}
        >
          <option value="" disabled>Select a customer…</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="title">Job title</Label>
        <Input id="title" name="title" required defaultValue={values?.title ?? ""} placeholder="Kitchen faucet replacement" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={values?.status ?? "lead"}>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="scheduled_date">Scheduled date</Label>
          <Input id="scheduled_date" name="scheduled_date" type="date" defaultValue={values?.scheduled_date ?? ""} />
        </div>
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={4} defaultValue={values?.description ?? ""} />
      </div>
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
