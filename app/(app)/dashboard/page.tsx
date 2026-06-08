import Link from "next/link";
import { Briefcase, Receipt, DollarSign, Users, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { PinNudge } from "@/components/pin-nudge";
import { formatCurrency, formatDate } from "@/lib/utils";

const OPEN = ["lead", "quoted", "scheduled", "in_progress"];

export default async function DashboardPage() {
  const profile = await getProfile();
  const supabase = await createClient();

  const [{ data: jobs }, { data: invoices }, { data: payments }, { count: customerCount }, { data: recent }] =
    await Promise.all([
      supabase.from("jobs").select("status"),
      supabase.from("documents").select("total, status").eq("type", "invoice"),
      supabase.from("payments").select("amount, paid_at"),
      supabase.from("customers").select("*", { count: "exact", head: true }),
      supabase
        .from("jobs")
        .select("id, title, status, created_at, customers(name)")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const openJobs = (jobs ?? []).filter((j) => OPEN.includes(j.status)).length;
  const collected = (payments ?? []).reduce((s, p) => s + p.amount, 0);
  const outstanding = (invoices ?? [])
    .filter((i) => i.status !== "paid" && i.status !== "void")
    .reduce((s, i) => s + i.total, 0);

  const now = new Date();
  const collectedThisMonth = (payments ?? [])
    .filter((p) => {
      if (!p.paid_at) return false;
      const d = new Date(p.paid_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, p) => s + p.amount, 0);

  const { data: hasPin } = await supabase.rpc("has_user_pin");

  const stats = [
    { label: "Open jobs", value: String(openJobs), icon: Briefcase, href: "/jobs" },
    { label: "Outstanding", value: formatCurrency(outstanding), icon: Receipt, href: "/jobs" },
    { label: "Collected (mo)", value: formatCurrency(collectedThisMonth), icon: DollarSign, href: "/jobs" },
    { label: "Customers", value: String(customerCount ?? 0), icon: Users, href: "/customers" },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Welcome${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}`}
        subtitle={profile?.orgs.name}
      />

      {!hasPin && <PinNudge />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="rounded-[--radius] border border-border bg-surface p-5 hover:border-accent">
            <div className="flex items-center justify-between">
              <span className="label-industrial">{label}</span>
              <Icon size={18} className="text-accent" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 rounded-[--radius] border border-border bg-surface p-5">
        <p className="label-industrial">Lifetime collected</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight text-success">{formatCurrency(collected)}</p>
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <p className="label-industrial">Recent jobs</p>
          <Link href="/jobs" className="flex items-center gap-1 text-sm text-accent hover:underline">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {!recent?.length ? (
          <div className="rounded-[--radius] border border-dashed border-border p-10 text-center text-muted">
            No jobs yet.{" "}
            <Link href="/jobs/new" className="font-semibold text-accent hover:underline">Create your first job</Link>.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-[--radius] border border-border bg-surface">
            {recent.map((j) => {
              const customer = j.customers as unknown as { name: string } | null;
              return (
                <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-bg">
                  <div>
                    <p className="font-medium">{j.title}</p>
                    <p className="text-sm text-muted">{customer?.name ?? "—"} · {formatDate(j.created_at)}</p>
                  </div>
                  <Badge tone={j.status}>{j.status}</Badge>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
