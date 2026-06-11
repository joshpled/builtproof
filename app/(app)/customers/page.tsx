import Link from "next/link";
import { Plus, Phone, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { getDict } from "@/lib/i18n/server";
import { plural } from "@/lib/i18n/t";

export default async function CustomersPage() {
  const d = await getDict();
  const supabase = await createClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("id, name, phone, address, jobs(count)")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={d.customers.title}
        subtitle={d.customers.subtitle}
        action={
          <Link href="/customers/new">
            <Button><Plus size={18} /> {d.customers.newCustomer}</Button>
          </Link>
        }
      />

      {!customers?.length ? (
        <div className="rounded-(--radius) border border-dashed border-border p-12 text-center text-muted">
          {d.customers.emptyList}
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-(--radius) border border-border bg-surface">
          {customers.map((c) => {
            const jobCount = (c.jobs as unknown as { count: number }[])?.[0]?.count ?? 0;
            return (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-bg"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{c.name}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    {c.phone && <span className="flex items-center gap-1"><Phone size={14} />{c.phone}</span>}
                    {c.address && <span className="flex items-center gap-1 truncate"><MapPin size={14} />{c.address}</span>}
                  </div>
                </div>
                <span className="shrink-0 text-sm text-muted">
                  {plural(jobCount, {
                    one: d.customers.jobCountOne,
                    other: d.customers.jobCountOther,
                  })}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
