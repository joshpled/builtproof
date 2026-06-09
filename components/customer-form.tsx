"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDict } from "@/lib/i18n/client";

export type CustomerValues = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
};

export function CustomerForm({
  action,
  values,
  submitLabel,
}: {
  action: (formData: FormData) => void;
  values?: CustomerValues;
  submitLabel?: string;
}) {
  const d = useDict();
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="name">{d.customers.name}</Label>
        <Input id="name" name="name" required defaultValue={values?.name ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">{d.customers.phone}</Label>
          <Input id="phone" name="phone" type="tel" defaultValue={values?.phone ?? ""} />
        </div>
        <div>
          <Label htmlFor="email">{d.customers.email}</Label>
          <Input id="email" name="email" type="email" defaultValue={values?.email ?? ""} />
        </div>
      </div>
      <div>
        <Label htmlFor="address">{d.customers.address}</Label>
        <Input id="address" name="address" defaultValue={values?.address ?? ""} />
      </div>
      <div>
        <Label htmlFor="notes">{d.customers.notes}</Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={values?.notes ?? ""} />
      </div>
      <Button type="submit">{submitLabel ?? d.customers.saveCustomer}</Button>
    </form>
  );
}
