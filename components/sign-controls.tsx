"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { PenLine, Send, Copy, Check, X, ShieldCheck, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/signature-pad";
import { formatDate } from "@/lib/utils";
import { defaultLocale, localeNames, type Locale } from "@/lib/i18n/config";
import { useDict, useLocale } from "@/lib/i18n/client";
import { errMsg, t } from "@/lib/i18n/t";
import { LangPicker } from "@/components/lang-picker";
import { Stamp } from "@/components/stamp";
import { signInPerson, createSignToken, setDocumentLang } from "@/app/(app)/documents/actions";

const subscribeNoop = () => () => {};

export function SignControls({
  docId,
  signedAt,
  signerName,
  signerMethod,
  docLang = defaultLocale,
  isEmpty = false,
  balanceCents = 0,
}: {
  docId: string;
  signedAt: string | null;
  signerName: string | null;
  signerMethod: string | null;
  // Language the customer-facing signing page renders in.
  docLang?: Locale;
  // No line items yet — sending/signing is blocked (server enforces it too).
  isEmpty?: boolean;
  // Outstanding balance; drives the "record payment" nudge once signed.
  balanceCents?: number;
}) {
  const d = useDict();
  const uiLocale = useLocale();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [pending, startTransition] = useTransition();

  // Signing-page language, optimistic over documents.lang. The editor on the same
  // page has its own picker, so adopt prop changes that arrive via revalidation.
  const [lang, setLang] = useState<Locale>(docLang);
  const [prevDocLang, setPrevDocLang] = useState<Locale>(docLang);
  if (docLang !== prevDocLang) {
    setPrevDocLang(docLang);
    setLang(docLang);
  }

  function changeLang(next: Locale) {
    setLang(next);
    void setDocumentLang(docId, next);
  }
  // navigator only exists client-side; reading it via useSyncExternalStore keeps
  // the server render and first client render consistent (false → re-render true).
  const canShare = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator.share === "function",
    () => false,
  );

  if (signedAt) {
    return (
      <div className="rounded-(--radius) border border-success/30 bg-success/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-semibold text-success">
              <ShieldCheck size={18} /> {d.signControls.signed}
            </p>
            <p className="mt-1 text-sm text-ink">
              {signerName ?? d.signControls.customerFallback} · {formatDate(signedAt, uiLocale)}
              {signerMethod && (
                <span className="text-muted">
                  {" "}
                  (
                  {signerMethod === "in_person"
                    ? d.signControls.methodInPerson
                    : d.signControls.methodRemote}
                  )
                </span>
              )}
            </p>
            <p className="mt-1 text-xs text-muted">{d.signControls.lockedNote}</p>
          </div>
          <Stamp>
            <Check size={14} strokeWidth={3} /> {d.signControls.signed}
          </Stamp>
        </div>
        {balanceCents > 0 && (
          <a href="#payments" className="mt-3 block">
            <Button size="sm" className="w-full sm:w-auto">
              {d.documents.recordPayment}
            </Button>
          </a>
        )}
      </div>
    );
  }

  function submitInPerson() {
    setError(null);
    startTransition(async () => {
      const res = await signInPerson(docId, name, image ?? "");
      if (res?.error) setError(errMsg(d.errors, res.error));
      else setModalOpen(false);
    });
  }

  function makeLink() {
    setError(null);
    startTransition(async () => {
      const res = await createSignToken(docId);
      if (res?.error) setError(errMsg(d.errors, res.error));
      else if (res?.url) setLink(res.url);
    });
  }

  // Legacy fallback for browsers where the async clipboard API is unavailable
  // or rejects (iOS Safari can reject on permission/gesture-timing grounds).
  function legacyCopy(text: string): boolean {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  async function copy() {
    if (!link) return;
    setCopyError(false);
    let ok = false;
    try {
      await navigator.clipboard.writeText(link);
      ok = true;
    } catch {
      ok = legacyCopy(link);
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      setCopyError(true);
    }
  }

  async function share() {
    if (!link) return;
    try {
      await navigator.share({ url: link });
    } catch {
      // User dismissed the share sheet — not an error.
    }
  }

  return (
    <div className="rounded-(--radius) border border-border bg-surface p-4">
      <p className="label-industrial mb-3">{d.signControls.signature}</p>
      {/* Send is THE next step (the demo's big orange button); in-person is the alternate. */}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={makeLink} disabled={pending || isEmpty}>
          <Send size={16} /> {d.signControls.sendForSignature}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setModalOpen(true)} disabled={isEmpty}>
          <PenLine size={16} /> {d.signControls.signInPerson}
        </Button>
      </div>
      {isEmpty && <p className="mt-2 text-sm text-muted">{d.signControls.emptyHint}</p>}

      {link && (
        <div className="mt-3">
          <Label>{d.signControls.shareableLink}</Label>
          <div className="flex gap-2">
            {/* No font-size override: the Input's text-[16px] base is what keeps
                iOS Safari from zooming on focus (text-* utilities remap to <16px
                on mobile via globals.css). */}
            <Input readOnly value={link} onFocus={(e) => e.target.select()} />
            <Button size="icon" variant="outline" onClick={copy} aria-label={d.signControls.copyLink}>
              {copied ? <Check size={16} className="text-success" /> : <Copy size={16} />}
            </Button>
          </div>
          {canShare && (
            <Button variant="dark" className="mt-2 w-full sm:w-auto" onClick={share}>
              <Share2 size={16} /> {d.signControls.shareLink}
            </Button>
          )}
          {copyError && <p className="mt-1 text-sm text-danger">{d.signControls.copyFailed}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{d.signControls.signingLanguage}</span>
            <LangPicker value={lang} onChange={changeLang} label={d.signControls.signingLanguage} />
          </div>
          <p className="mt-1 text-xs text-muted">
            {d.signControls.sendToCustomer}{" "}
            {t(d.signControls.customerSeesIn, { language: localeNames[lang] })}
          </p>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {/* In-person modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4">
          <div className="w-full max-w-md rounded-(--radius) border border-border bg-surface p-5 shadow-lg">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold">{d.signControls.customerSignature}</h3>
              <button onClick={() => setModalOpen(false)} className="text-muted hover:text-ink">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="signer">{d.signControls.customerName}</Label>
                <Input id="signer" value={name} onChange={(e) => setName(e.target.value)} placeholder={d.sign.namePlaceholder} />
              </div>
              <div>
                <Label>{d.signControls.signature}</Label>
                <SignaturePad onChange={setImage} />
              </div>
              {error && <p className="text-sm text-danger">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setModalOpen(false)}>{d.common.cancel}</Button>
                <Button onClick={submitInPerson} disabled={pending || !name.trim() || !image}>
                  {pending ? d.common.saving : d.signControls.applySignature}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
