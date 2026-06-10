"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUp, signInWithGoogle } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/components/google-icon";
import { Wrench } from "lucide-react";
import { useDict } from "@/lib/i18n/client";

export default function SignupPage() {
  const d = useDict();
  const [state, action, pending] = useActionState(signUp, null);
  const [gState, gAction, gPending] = useActionState(signInWithGoogle, null);

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-4">
      <Link href="/" className="mb-8 flex items-center gap-2 self-center">
        <span className="flex h-9 w-9 items-center justify-center rounded-[--radius] bg-charcoal text-accent">
          <Wrench size={20} />
        </span>
        <span className="text-xl font-extrabold tracking-tight">Builtproof</span>
      </Link>

      <div className="rounded-[--radius] border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{d.auth.startFree}</h1>
        <p className="mt-1 text-sm text-muted">{d.auth.setupMinute}</p>

        <form action={gAction} className="mt-6">
          <Button type="submit" variant="outline" className="w-full" disabled={gPending}>
            <GoogleIcon /> {gPending ? d.auth.connecting : d.auth.continueWithGoogle}
          </Button>
          {gState?.error && <p className="mt-2 text-sm text-danger">{gState.error}</p>}
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted">{d.auth.or}</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <form action={action} className="space-y-4">
          <div>
            <Label htmlFor="company_name">{d.auth.companyName}</Label>
            <Input id="company_name" name="company_name" required placeholder={d.auth.companyPlaceholder} />
          </div>
          <div>
            <Label htmlFor="full_name">{d.auth.yourName}</Label>
            <Input id="full_name" name="full_name" placeholder={d.auth.yourNamePlaceholder} />
          </div>
          <div>
            <Label htmlFor="email">{d.auth.email}</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="password">{d.auth.password}</Label>
            <Input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" />
            <p className="mt-1 text-xs text-muted">{d.auth.passwordMin}</p>
          </div>
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          {state?.ok && <p className="text-sm text-success">{state.ok}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? d.auth.creating : d.auth.createAccount}
          </Button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-muted">
        {d.auth.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          {d.auth.signIn}
        </Link>
      </p>
    </div>
  );
}
