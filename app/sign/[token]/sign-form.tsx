"use client";

import { useState, useTransition } from "react";
import { ShieldCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/signature-pad";
import { DocumentPDF, type PdfData } from "@/components/document-pdf";
import { submitRemoteSignature } from "./actions";

export function SignForm({ token, pdf }: { token: string; pdf: PdfData }) {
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
      if (res?.error) setError(res.error);
      else setSigned(true);
    });
  }

  async function download() {
    const { pdf: makePdf } = await import("@react-pdf/renderer");
    const data: PdfData = {
      ...pdf,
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
      <div className="mt-6 rounded-[--radius] border border-success/30 bg-success/5 p-6 text-center">
        <ShieldCheck size={32} className="mx-auto text-success" />
        <h2 className="mt-2 text-lg font-bold">Signed — thank you!</h2>
        <p className="mt-1 text-sm text-muted">
          {pdf.org.name} has been notified. Keep a copy for your records.
        </p>
        <Button variant="dark" className="mt-4" onClick={download}>
          <Download size={16} /> Download signed copy
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-[--radius] border border-border bg-surface p-5">
      <p className="label-industrial mb-3">Sign to approve</p>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Your name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
          </div>
          <div>
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Signature</Label>
          <SignaturePad onChange={setImage} />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button onClick={submit} disabled={pending || !name.trim() || !image} className="w-full sm:w-auto">
          {pending ? "Submitting…" : "Sign & submit"}
        </Button>
        <p className="text-xs text-muted">
          By signing you agree this is your electronic signature on this {pdf.type}.
        </p>
      </div>
    </div>
  );
}
