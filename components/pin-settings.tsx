"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LockOpen } from "lucide-react";
import { setPin as setPinAction, clearPin as clearPinAction } from "@/app/auth/pin-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PinSettings({ hasPin }: { hasPin: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setEditing(false);
    setPin("");
    setConfirm("");
    setError(null);
  }

  async function save() {
    setError(null);
    if (pin.length < 4) return setError("PIN must be at least 4 digits.");
    if (pin !== confirm) return setError("Those PINs don't match.");
    setBusy(true);
    const res = await setPinAction(pin);
    setBusy(false);
    if (res.error) return setError(res.error);
    reset();
    router.refresh();
  }

  async function remove() {
    setBusy(true);
    await clearPinAction();
    setBusy(false);
    router.refresh();
  }

  if (editing) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted">
          Choose a 4–8 digit PIN. You&apos;ll use it to jump straight back in instead of
          signing in again.
        </p>
        <div className="grid max-w-xs gap-3">
          <div>
            <Label htmlFor="pin">New PIN</Label>
            <Input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="text-[16px]"
            />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm PIN</Label>
            <Input
              id="confirm"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="text-[16px]"
            />
          </div>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button size="sm" disabled={busy || pin.length < 4} onClick={save}>
            {busy ? "Saving…" : "Save PIN"}
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (hasPin) {
    return (
      <div>
        <p className="flex items-center gap-2 font-semibold text-success">
          <Lock size={18} /> Quick-unlock PIN is on
        </p>
        <p className="mt-1 text-sm text-muted">
          After 15 minutes idle, enter your PIN to continue — no full sign-in needed.
        </p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Change PIN
          </Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={remove}>
            <LockOpen size={16} /> Turn off
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted">
        Set a PIN to get back in fast without signing in every time. Your login stays
        secure — the PIN just unlocks the screen on this device.
      </p>
      <Button size="sm" className="mt-3" onClick={() => setEditing(true)}>
        <Lock size={16} /> Set up a PIN
      </Button>
    </div>
  );
}
