import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createCustomer } from "../actions";
import { CustomerForm } from "@/components/customer-form";
import { PageHeader } from "@/components/page-header";
import { getDict } from "@/lib/i18n/server";

export default async function NewCustomerPage() {
  const d = await getDict();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {d.customers.title}
      </Link>
      <PageHeader title={d.customers.newCustomer} />
      <div className="rounded-[--radius] border border-border bg-surface p-6">
        <CustomerForm action={createCustomer} />
      </div>
    </div>
  );
}
