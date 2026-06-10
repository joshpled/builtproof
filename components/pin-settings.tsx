"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LockOpen } from "lucide-react";
import { setPin as setPinAction, clearPin as clearPinAction } from "@/app/auth/pin-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDict } from "@/lib/i18n/client";
import { errMsg } from "@/lib/i18n/t";

export function PinSettings({ hasPin }: { hasPin: boolean }) {
  const d = useDict();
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
    if (pin.length < 4) return setError(d.pin.pinTooShort);
    if (pin !== confirm) return setError(d.pin.pinMismatch);
    setBusy(true);
    const res = await setPinAction(pin);
    setBusy(false);
    if (res.error) return setError(errMsg(d.errors, res.error));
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
        <p className="text-sm text-muted">{d.pin.choosePin}</p>
        <div className="grid max-w-xs gap-3">
          <div>
            <Label htmlFor="pin">{d.pin.newPin}</Label>
            <Input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
            />
          </div>
          <div>
            <Label htmlFor="confirm">{d.pin.confirmPin}</Label>
            <Input
              id="confirm"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
            />
          </div>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button size="sm" disabled={busy || pin.length < 4} onClick={save}>
            {busy ? d.common.saving : d.pin.savePin}
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            {d.common.cancel}
          </Button>
        </div>
      </div>
    );
  }

  if (hasPin) {
    return (
      <div>
        <p className="flex items-center gap-2 font-semibold text-success">
          <Lock size={18} /> {d.pin.pinOn}
        </p>
        <p className="mt-1 text-sm text-muted">{d.pin.pinOnNote}</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {d.pin.changePin}
          </Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={remove}>
            <LockOpen size={16} /> {d.pin.turnOff}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted">{d.pin.setupNote}</p>
      <Button size="sm" className="mt-3" onClick={() => setEditing(true)}>
        <Lock size={16} /> {d.pin.setupPin}
      </Button>
    </div>
  );
}
