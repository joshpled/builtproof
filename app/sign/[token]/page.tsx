import { Wrench, FileWarning, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { DocType } from "@/lib/constants";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictFor } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";
import { SignForm } from "./sign-form";
import type { PdfData } from "@/components/document-pdf";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-[--radius] bg-charcoal text-accent">
            <Wrench size={18} />
          </span>
          <span className="font-extrabold tracking-tight">Builtproof</span>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">{children}</main>
    </div>
  );
}

function Notice({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-[--radius] border border-border bg-surface p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-bg text-muted">
        {icon}
      </div>
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </div>
  );
}

// Error states render before we can know the document's language, so show both.
function BilingualNotice({
  icon,
  pick,
}: {
  icon: React.ReactNode;
  pick: (d: ReturnType<typeof getDictFor>) => { title: string; body: string };
}) {
  const en = pick(getDictFor("en"));
  const es = pick(getDictFor("es"));
  return (
    <div className="space-y-4">
      <Notice icon={icon} title={en.title} body={en.body} />
      <Notice icon={icon} title={es.title} body={es.body} />
    </div>
  );
}

type DocJson = PdfData & {
  id: string;
  status: string;
  already_signed: boolean;
  lang: string;
};

export default async function SignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!UUID.test(token)) {
    return (
      <Shell>
        <BilingualNotice
          icon={<FileWarning size={22} />}
          pick={(d) => ({ title: d.sign.invalidLink, body: d.sign.invalidLinkBody })}
        />
      </Shell>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_document_for_signing", { p_token: token });

  if (!data) {
    return (
      <Shell>
        <BilingualNotice
          icon={<FileWarning size={22} />}
          pick={(d) => ({ title: d.sign.notFound, body: d.sign.notFoundBody })}
        />
      </Shell>
    );
  }

  const doc = data as DocJson;
  // The page renders in the language the sender chose for this document.
  const lang: Locale = isLocale(doc.lang) ? doc.lang : defaultLocale;
  const d = getDictFor(lang);

  if (doc.already_signed) {
    return (
      <Shell>
        <Notice
          icon={<ShieldCheck size={22} className="text-success" />}
          title={d.sign.alreadySigned}
          body={d.sign.alreadySignedBody}
        />
      </Shell>
    );
  }

  // Items can be emptied after the link was shared; record_signature also
  // rejects this server-side (migration 0011), this is the friendly face of it.
  if (doc.items.length === 0) {
    return (
      <Shell>
        <Notice
          icon={<FileWarning size={22} />}
          title={d.sign.nothingToSign}
          body={d.sign.nothingToSignBody}
        />
      </Shell>
    );
  }

  const pdf: PdfData = {
    type: doc.type,
    lang,
    number: doc.number,
    issued_date: doc.issued_date,
    due_date: doc.due_date,
    notes: doc.notes,
    subtotal: doc.subtotal,
    tax: doc.tax,
    total: doc.total,
    org: doc.org,
    customer: doc.customer,
    items: doc.items,
  };

  return (
    <Shell>
      <p className="label-industrial">{doc.org.name}</p>
      <h1 className="text-2xl font-bold tracking-tight">
        {d.pdf[doc.type as DocType] ?? doc.type} #{doc.number}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {t(d.sign.forLine, {
          name: doc.customer.name,
          date: formatDate(doc.issued_date, lang),
        })}
      </p>

      {/* Read-only summary */}
      <div className="mt-6 overflow-hidden rounded-[--radius] border border-border bg-surface">
        <div className="border-b border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
          <div className="flex justify-between">
            <span>{d.pdf.description}</span>
            <span>{d.pdf.amount}</span>
          </div>
        </div>
        {doc.items.map((i, idx) => (
          <div key={idx} className="flex justify-between border-b border-border px-4 py-3 text-sm">
            <span>{i.description} <span className="text-muted">× {i.qty}</span></span>
            <span className="font-medium">{formatCurrency(i.amount, lang)}</span>
          </div>
        ))}
        <div className="space-y-1 px-4 py-3 text-sm">
          <div className="flex justify-between text-muted"><span>{d.pdf.subtotal}</span><span>{formatCurrency(doc.subtotal, lang)}</span></div>
          <div className="flex justify-between text-muted"><span>{d.pdf.tax}</span><span>{formatCurrency(doc.tax, lang)}</span></div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><span>{d.pdf.total}</span><span>{formatCurrency(doc.total, lang)}</span></div>
        </div>
      </div>

      {doc.notes && (
        <div className="mt-4 rounded-[--radius] border border-border bg-surface p-4 text-sm">
          <p className="label-industrial mb-1">{d.pdf.notes}</p>
          {doc.notes}
        </div>
      )}

      <SignForm token={token} pdf={pdf} lang={lang} />
    </Shell>
  );
}
