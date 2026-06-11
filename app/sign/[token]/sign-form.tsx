"use client";

import { useState, useTransition } from "react";
import { ShieldCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/signature-pad";
import { DocumentPDF, type PdfData } from "@/components/document-pdf";
import type { DocType } from "@/lib/constants";
import { defaultLocale, type Locale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { errMsg, t } from "@/lib/i18n/t";
import { submitRemoteSignature } from "./actions";

export function SignForm({
  token,
  pdf,
  lang = defaultLocale,
}: {
  token: string;
  pdf: PdfData;
  // Follows the document's language, not the (public) visitor's cookie.
  lang?: Locale;
}) {
  const d = dictionaries[lang];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signed, setSigned] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await submitRemoteSignature(token, name.trim(), email.trim(), image ?? "");
      if ("error" in res) setError(errMsg(d.errors, res.error));
      else setSigned(true);
    });
  }

  async function download() {
    const { pdf: makePdf } = await import("@react-pdf/renderer");
    const data: PdfData = {
      ...pdf,
      lang,
      signature: { name: name.trim(), signed_at: new Date().toISOString(), image: image! },
    };
    const blob = await makePdf(<DocumentPDF data={data} />).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pdf.type}-${pdf.number ?? "doc"}-signed.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (signed) {
    return (
      <div className="mt-6 rounded-(--radius) border border-success/30 bg-success/5 p-6 text-center">
        <ShieldCheck size={32} className="mx-auto text-success" />
        <h2 className="mt-2 text-lg font-bold">{d.sign.signedThankYou}</h2>
        <p className="mt-1 text-sm text-muted">
          {t(d.sign.orgNotified, { org: pdf.org.name })}
        </p>
        <Button variant="dark" className="mt-4" onClick={download}>
          <Download size={16} /> {d.sign.downloadSignedCopy}
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-(--radius) border border-border bg-surface p-5">
      <p className="label-industrial mb-3">{d.sign.signToApprove}</p>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">{d.sign.yourName}</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={d.sign.namePlaceholder} />
          </div>
          <div>
            <Label htmlFor="email">{d.sign.emailOptional}</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>{d.sign.signature}</Label>
          <SignaturePad onChange={setImage} />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button onClick={submit} disabled={pending || !name.trim() || !image} className="w-full sm:w-auto">
          {pending ? d.sign.submitting : d.sign.signAndSubmit}
        </Button>
        <p className="text-xs text-muted">
          {t(d.sign.agreeText, {
            docType: (d.pdf[pdf.type as DocType] ?? pdf.type).toLowerCase(),
          })}
        </p>
      </div>
    </div>
  );
}
