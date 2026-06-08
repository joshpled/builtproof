import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { createMaterialList } from "./actions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function MaterialsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const { data: lists } = await supabase
    .from("material_lists")
    .select("id, name, status, created_at, jobs(id, title), material_items(qty, unit_cost)")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Materials"
        subtitle="Build shopping lists, compare Home Depot vs Lowe's, and print pickup lists."
        action={
          <form action={createMaterialList}>
            <Button type="submit" size="sm">
              <Plus size={16} /> New list
            </Button>
          </form>
        }
      />

      {!lists?.length ? (
        <div className="rounded-[--radius] border border-dashed border-border p-12 text-center text-sm text-muted">
          No materials lists yet. Create one to organize materials and compare store pricing.
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-[--radius] border border-border bg-surface">
          {lists.map((m) => {
            const items = (m.material_items as { qty: number; unit_cost: number }[]) ?? [];
            const cost = items.reduce(
              (s, i) => s + Math.round((i.qty || 0) * (i.unit_cost || 0)),
              0
            );
            const job = m.jobs as unknown as { id: string; title: string } | null;
            return (
              <Link
                key={m.id}
                href={`/materials/${m.id}`}
                className="flex items-center justify-between gap-3 p-4 hover:bg-bg"
              >
                <div className="flex items-center gap-3">
                  <ListChecks size={18} className="text-muted" />
                  <div>
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-muted">
                      {items.length} item{items.length === 1 ? "" : "s"}
                      {job ? ` · ${job.title}` : ""} · {formatDate(m.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatCurrency(cost)}</span>
                  <Badge
                    tone={
                      m.status === "ordered"
                        ? "completed"
                        : m.status === "archived"
                          ? "closed"
                          : "draft"
                    }
                  >
                    {m.status}
                  </Badge>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
