"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUp, signInWithGoogle } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/components/google-icon";
import { Wrench } from "lucide-react";

export default function SignupPage() {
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
        <h1 className="text-2xl font-bold">Start free</h1>
        <p className="mt-1 text-sm text-muted">Set up your business in under a minute.</p>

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
            <Label htmlFor="company_name">Company name</Label>
            <Input id="company_name" name="company_name" required placeholder="Ace Handyman Services" />
          </div>
          <div>
            <Label htmlFor="full_name">Your name</Label>
            <Input id="full_name" name="full_name" placeholder="Jordan Smith" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" />
            <p className="mt-1 text-xs text-muted">At least 10 characters.</p>
          </div>
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          {state?.ok && <p className="text-sm text-success">{state.ok}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating…" : "Create account"}
          </Button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
