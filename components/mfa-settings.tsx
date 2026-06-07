"use client";

import { useEffect, useState, useCallback } from "react";
import { ShieldCheck, ShieldOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Factor = { id: string; friendly_name: string | null; status: string };

export function MfaSettings() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState<Factor[]>([]);
  const [enroll, setEnroll] = useState<{ factorId: string; qr: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setFactors((data?.totp ?? []) as Factor[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // Fetch inside the async callback (not synchronously in the effect body).
    supabase.auth.mfa.listFactors().then(({ data }) => {
      setFactors((data?.totp ?? []) as Factor[]);
      setLoading(false);
    });
  }, [supabase]);

  const verified = factors.filter((f) => f.status === "verified");

  async function startEnroll() {
    setError(null);
    setBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
    setBusy(false);
    if (error) return setError(error.message);
    setEnroll({ factorId: data.id, qr: data.totp.qr_code });
  }

  async function confirmEnroll() {
    if (!enroll) return;
    setError(null);
    setBusy(true);
    const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId: enroll.factorId });
    if (chErr) { setBusy(false); return setError(chErr.message); }
    const { error: vErr } = await supabase.auth.mfa.verify({
      factorId: enroll.factorId,
      challengeId: ch.id,
      code: code.trim(),
    });
    setBusy(false);
    if (vErr) return setError(vErr.message);
    setEnroll(null);
    setCode("");
    await load();
  }

  async function cancelEnroll() {
    if (enroll) await supabase.auth.mfa.unenroll({ factorId: enroll.factorId });
    setEnroll(null);
    setCode("");
    setError(null);
  }

  async function disable(factorId: string) {
    setBusy(true);
    await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    await load();
  }

  if (loading) {
    return <p className="text-sm text-muted"><Loader2 size={16} className="inline animate-spin" /> Loading…</p>;
  }

  if (verified.length > 0) {
    return (
      <div>
        <p className="flex items-center gap-2 font-semibold text-success">
          <ShieldCheck size={18} /> Two-factor authentication is on
        </p>
        <p className="mt-1 text-sm text-muted">
          You&apos;ll be asked for a code from your authenticator app at sign-in.
        </p>
        <Button variant="danger" size="sm" className="mt-3" disabled={busy} onClick={() => disable(verified[0].id)}>
          <ShieldOff size={16} /> Disable 2FA
        </Button>
      </div>
    );
  }

  if (enroll) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted">
          Scan this QR code with an authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code.
        </p>
        {/* qr is an SVG data URL from Supabase */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enroll.qr} alt="2FA QR code" className="h-44 w-44 rounded-[--radius] border border-border bg-white p-2" />
        <div className="max-w-xs">
          <Label htmlFor="code">6-digit code</Label>
          <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                 value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button size="sm" disabled={busy || code.trim().length < 6} onClick={confirmEnroll}>
            {busy ? "Verifying…" : "Verify & enable"}
          </Button>
          <Button size="sm" variant="ghost" onClick={cancelEnroll}>Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted">
        Add a second layer of protection. Strongly recommended for accounts holding customer and payment data.
      </p>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <Button size="sm" className="mt-3" disabled={busy} onClick={startEnroll}>
        <ShieldCheck size={16} /> Enable 2FA
      </Button>
    </div>
  );
}
