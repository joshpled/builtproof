import { redirect } from "next/navigation";
import { CreditCard, ShieldCheck, Lock, Moon, Sun, SunMoon } from "lucide-react";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getTheme } from "@/lib/theme-server";
import { type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { updateOrg, setTheme } from "./actions";
import { PageHeader } from "@/components/page-header";
import { MfaSettings } from "@/components/mfa-settings";
import { PinSettings } from "@/components/pin-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDict } from "@/lib/i18n/server";

export default async function SettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const d = await getDict();
  const org = profile.orgs;

  const supabase = await createClient();
  const { data: hasPin } = await supabase.rpc("has_user_pin");
  const theme = await getTheme(profile.preferred_theme);

  // Keyed by value (not tuple position) so reordering `themes` can't swap labels.
  const themeOptions: { value: Theme; label: string; icon: typeof Moon }[] = [
    { value: "dark", label: d.settings.themeDark, icon: Moon },
    { value: "light", label: d.settings.themeLight, icon: Sun },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={d.settings.title} subtitle={d.settings.subtitle} />

      <div className="rounded-(--radius) border border-border bg-surface p-6">
        <p className="label-industrial mb-4">{d.settings.businessProfile}</p>
        <form action={updateOrg} className="space-y-4">
          <div>
            <Label htmlFor="name">{d.settings.companyName}</Label>
            <Input id="name" name="name" required defaultValue={org.name} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone">{d.settings.phone}</Label>
              <Input id="phone" name="phone" type="tel" defaultValue={org.phone ?? ""} />
            </div>
            <div>
              <Label htmlFor="email">{d.settings.email}</Label>
              <Input id="email" name="email" type="email" defaultValue={org.email ?? ""} />
            </div>
          </div>
          <div>
            <Label htmlFor="address">{d.settings.address}</Label>
            <Input id="address" name="address" defaultValue={org.address ?? ""} />
          </div>

          <div className="border-t border-border pt-4">
            <p className="label-industrial mb-1">{d.settings.materialsPricing}</p>
            <p className="mb-3 text-xs text-muted">{d.settings.materialsPricingNote}</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="materials_zip">{d.settings.zipCode}</Label>
                <Input id="materials_zip" name="materials_zip" defaultValue={org.materials_zip ?? ""} />
              </div>
              <div>
                <Label htmlFor="hd_store_id">{d.settings.hdStore}</Label>
                <Input id="hd_store_id" name="hd_store_id" defaultValue={org.hd_store_id ?? ""} />
              </div>
              <div>
                <Label htmlFor="lowes_store_id">{d.settings.lowesStore}</Label>
                <Input id="lowes_store_id" name="lowes_store_id" defaultValue={org.lowes_store_id ?? ""} />
              </div>
            </div>
          </div>

          <Button type="submit">{d.settings.saveChanges}</Button>
        </form>
      </div>

      {/* Appearance */}
      <div className="mt-6 rounded-(--radius) border border-border bg-surface p-6">
        <p className="label-industrial mb-1 flex items-center gap-1">
          <SunMoon size={14} /> {d.settings.appearance}
        </p>
        <p className="mb-3 text-xs text-muted">{d.settings.appearanceNote}</p>
        <form
          action={setTheme}
          className="flex w-fit overflow-hidden rounded-(--radius) border border-border"
        >
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              name="theme"
              value={value}
              aria-pressed={theme === value}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-base font-semibold transition-colors",
                theme === value
                  ? "bg-accent text-accent-fg"
                  : "bg-surface text-muted hover:text-ink"
              )}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </form>
      </div>

      {/* Quick-unlock PIN */}
      <div className="mt-6 rounded-(--radius) border border-border bg-surface p-6">
        <p className="label-industrial mb-2 flex items-center gap-1">
          <Lock size={14} /> {d.settings.quickUnlock}
        </p>
        <PinSettings hasPin={Boolean(hasPin)} />
      </div>

      {/* Security / 2FA */}
      <div className="mt-6 rounded-(--radius) border border-border bg-surface p-6">
        <p className="label-industrial mb-2 flex items-center gap-1">
          <ShieldCheck size={14} /> {d.settings.security}
        </p>
        <MfaSettings />
      </div>

      {/* Stripe — v2 stub */}
      <div className="mt-6 rounded-(--radius) border border-border bg-surface p-6">
        <p className="label-industrial mb-2">{d.settings.onlinePayments}</p>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">{d.settings.stripeNote}</p>
          <Button variant="outline" size="sm" disabled>
            <CreditCard size={16} /> {d.settings.connectStripe}
          </Button>
        </div>
      </div>
    </div>
  );
}
