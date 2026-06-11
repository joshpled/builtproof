"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { unlockWithPin } from "@/app/auth/pin-actions";
import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/lib/i18n/client";
import { errMsg, plural, t } from "@/lib/i18n/t";

export function PinLock() {
  const d = useDict();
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
      setError(t(d.pin.tooManyTries, { mins }));
    } else if (typeof res.attemptsLeft === "number") {
      setError(
        plural(res.attemptsLeft, {
          one: d.pin.wrongPinOne,
          other: d.pin.wrongPinOther,
        })
      );
    } else {
      setError(res.error ? errMsg(d.errors, res.error) : d.pin.somethingWrong);
    }
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center px-4">
      <div className="rounded-(--radius) border border-border bg-surface p-6">
        <Lock size={28} className="text-accent" />
        <h1 className="mt-3 text-xl font-bold">{d.pin.enterYourPin}</h1>
        <p className="mt-1 text-sm text-muted">{d.pin.stillSignedIn}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pin.length >= 4) submit();
          }}
          className="mt-4"
        >
          <Label htmlFor="pin">{d.pin.pin}</Label>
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
            {busy ? d.pin.checking : d.pin.unlock}
          </Button>
        </form>

        <form action={signOut} className="mt-3">
          <button className="w-full text-center text-sm text-muted hover:underline">
            {d.pin.useFullSignIn}
          </button>
        </form>
      </div>
    </div>
  );
}
