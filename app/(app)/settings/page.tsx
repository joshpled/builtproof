import { redirect } from "next/navigation";
import { CreditCard, ShieldCheck, Lock } from "lucide-react";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { updateOrg } from "./actions";
import { PageHeader } from "@/components/page-header";
import { MfaSettings } from "@/components/mfa-settings";
import { PinSettings } from "@/components/pin-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function SettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const org = profile.orgs;

  const supabase = await createClient();
  const { data: hasPin } = await supabase.rpc("has_user_pin");

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" subtitle="Your business details appear on every document." />

      <div className="rounded-[--radius] border border-border bg-surface p-6">
        <p className="label-industrial mb-4">Business profile</p>
        <form action={updateOrg} className="space-y-4">
          <div>
            <Label htmlFor="name">Company name</Label>
            <Input id="name" name="name" required defaultValue={org.name} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" type="tel" defaultValue={org.phone ?? ""} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={org.email ?? ""} />
            </div>
          </div>
          <div>
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" defaultValue={org.address ?? ""} />
          </div>

          <div className="border-t border-border pt-4">
            <p className="label-industrial mb-1">Materials pricing</p>
            <p className="mb-3 text-xs text-muted">
              Builds local Home Depot / Lowe&apos;s price-check links for your materials lists.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="materials_zip">ZIP code</Label>
                <Input id="materials_zip" name="materials_zip" defaultValue={org.materials_zip ?? ""} />
              </div>
              <div>
                <Label htmlFor="hd_store_id">Home Depot store #</Label>
                <Input id="hd_store_id" name="hd_store_id" defaultValue={org.hd_store_id ?? ""} />
              </div>
              <div>
                <Label htmlFor="lowes_store_id">Lowe&apos;s store #</Label>
                <Input id="lowes_store_id" name="lowes_store_id" defaultValue={org.lowes_store_id ?? ""} />
              </div>
            </div>
          </div>

          <Button type="submit">Save changes</Button>
        </form>
      </div>

      {/* Quick-unlock PIN */}
      <div className="mt-6 rounded-[--radius] border border-border bg-surface p-6">
        <p className="label-industrial mb-2 flex items-center gap-1">
          <Lock size={14} /> Quick unlock
        </p>
        <PinSettings hasPin={Boolean(hasPin)} />
      </div>

      {/* Security / 2FA */}
      <div className="mt-6 rounded-[--radius] border border-border bg-surface p-6">
        <p className="label-industrial mb-2 flex items-center gap-1">
          <ShieldCheck size={14} /> Security
        </p>
        <MfaSettings />
      </div>

      {/* Stripe — v2 stub */}
      <div className="mt-6 rounded-[--radius] border border-border bg-surface p-6">
        <p className="label-industrial mb-2">Online payments</p>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            Connect Stripe to let customers pay invoices by card, deposited straight to your bank. Coming soon.
          </p>
          <Button variant="outline" size="sm" disabled>
            <CreditCard size={16} /> Connect Stripe
          </Button>
        </div>
      </div>
    </div>
  );
}
