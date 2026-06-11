"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { signIn, signInWithGoogle } from "@/app/auth/actions";
import { startDemo } from "@/app/(marketing)/demo-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/components/google-icon";
import { LoginNotice } from "@/components/login-notice";
import { Logo } from "@/components/brand/logo";
import { useDict } from "@/lib/i18n/client";

export default function LoginPage() {
  const d = useDict();
  const [state, action, pending] = useActionState(signIn, null);
  const [gState, gAction, gPending] = useActionState(signInWithGoogle, null);

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-4">
      <Link href="/" className="mb-8 self-center">
        <Logo chipClassName="h-9 w-9" textClassName="text-xl" />
      </Link>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-[0_0_48px_var(--color-accent-glow)]">
        <h1 className="text-2xl font-bold">{d.auth.signIn}</h1>
        <p className="mt-1 text-sm text-muted">{d.auth.welcomeBack}</p>

        <Suspense fallback={null}>
          <LoginNotice />
        </Suspense>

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
            <Label htmlFor="email">{d.auth.email}</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="password">{d.auth.password}</Label>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? d.auth.signingIn : d.auth.signIn}
          </Button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-muted">
        {d.auth.noAccount}{" "}
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          {d.auth.startFree}
        </Link>
      </p>
      {process.env.NEXT_PUBLIC_DEMO_ENABLED === "true" && (
        <form action={startDemo} className="mt-2 text-center">
          <button
            type="submit"
            className="text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {d.demo.tryDemo}
          </button>
        </form>
      )}
    </div>
  );
}
