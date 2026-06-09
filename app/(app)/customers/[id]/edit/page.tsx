import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { updateCustomer, deleteCustomer } from "../../actions";
import { CustomerForm } from "@/components/customer-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const d = await getDict();
  const supabase = await createClient();
  const { data: customer } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();
  if (!customer) notFound();

  const update = updateCustomer.bind(null, id);
  const remove = deleteCustomer.bind(null, id);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/customers/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {d.common.back}
      </Link>
      <PageHeader title={d.customers.editCustomer} />
      <div className="rounded-[--radius] border border-border bg-surface p-6">
        <CustomerForm action={update} values={customer} />
      </div>

      <form action={remove} className="mt-6">
        <Button type="submit" variant="danger" size="sm">{d.customers.deleteCustomer}</Button>
        <p className="mt-2 text-xs text-muted">{d.customers.deleteNote}</p>
      </form>
    </div>
  );
}
