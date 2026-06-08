"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { unlockWithPin } from "@/app/auth/pin-actions";
import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PinLock() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    const res = await unlockWithPin(pin);
    setBusy(false);
    if (res.ok) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    setPin("");
    if (res.lockedUntil) {
      const mins = Math.max(
        1,
        Math.ceil((new Date(res.lockedUntil).getTime() - Date.now()) / 60000)
      );
      setError(`Too many tries. Wait ${mins} min, or use full sign-in below.`);
    } else if (typeof res.attemptsLeft === "number") {
      setError(`Wrong PIN — ${res.attemptsLeft} ${res.attemptsLeft === 1 ? "try" : "tries"} left.`);
    } else {
      setError(res.error ?? "Something went wrong.");
    }
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center px-4">
      <div className="rounded-[--radius] border border-border bg-surface p-6">
        <Lock size={28} className="text-accent" />
        <h1 className="mt-3 text-xl font-bold">Enter your PIN</h1>
        <p className="mt-1 text-sm text-muted">
          You&apos;re still signed in — just enter your PIN to pick up where you left off.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pin.length >= 4) submit();
          }}
          className="mt-4"
        >
          <Label htmlFor="pin">PIN</Label>
          <Input
            id="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="••••"
            className="text-center text-2xl tracking-[0.5em]"
          />
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          <Button type="submit" className="mt-4 w-full" disabled={busy || pin.length < 4}>
            {busy ? "Checking…" : "Unlock"}
          </Button>
        </form>

        <form action={signOut} className="mt-3">
          <button className="w-full text-center text-sm text-muted hover:underline">
            Use full sign-in instead
          </button>
        </form>
      </div>
    </div>
  );
}
