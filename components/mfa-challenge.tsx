"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/lib/i18n/client";

export function MfaChallenge() {
  const d = useDict();
  const supabase = createClient();
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data }) => {
      const factor = data?.totp?.find((f) => f.status === "verified") ?? data?.totp?.[0];
      if (factor) setFactorId(factor.id);
    });
  }, [supabase]);

  async function verify() {
    if (!factorId) return;
    setError(null);
    setBusy(true);
    const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
    if (chErr) { setBusy(false); return setError(chErr.message); }
    const { error: vErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: ch.id,
      code: code.trim(),
    });
    setBusy(false);
    if (vErr) return setError(vErr.message);
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-sm flex-col justify-center px-4">
      <div className="rounded-(--radius) border border-border bg-surface p-6">
        <ShieldCheck size={28} className="text-accent" />
        <h1 className="mt-3 text-xl font-bold">{d.mfa.challengeTitle}</h1>
        <p className="mt-1 text-sm text-muted">{d.mfa.challengeNote}</p>
        <div className="mt-4">
          <Label htmlFor="code">{d.mfa.code}</Label>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
          />
        </div>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <Button className="mt-4 w-full" disabled={busy || code.trim().length < 6 || !factorId} onClick={verify}>
          {busy ? d.mfa.verifying : d.mfa.verify}
        </Button>
      </div>
    </div>
  );
}
