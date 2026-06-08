"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { signIn, signInWithGoogle } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/components/google-icon";
import { LoginNotice } from "@/components/login-notice";
import { Wrench } from "lucide-react";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, null);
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
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Welcome back. Pick up where you left off.</p>

        <Suspense fallback={null}>
          <LoginNotice />
        </Suspense>

        <form action={gAction} className="mt-6">
          <Button type="submit" variant="outline" className="w-full" disabled={gPending}>
            <GoogleIcon /> {gPending ? "Connecting…" : "Continue with Google"}
          </Button>
          {gState?.error && <p className="mt-2 text-sm text-danger">{gState.error}</p>}
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted">or</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <form action={action} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-muted">
        No account?{" "}
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          Start free
        </Link>
      </p>
    </div>
  );
}
