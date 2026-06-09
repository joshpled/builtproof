"use client";

import { useSearchParams } from "next/navigation";

// Renders a contextual banner from URL params on the login page:
//   ?reason=expired  → 7-day backstop forced a re-login
//   ?error=confirm   → an email/confirm link failed (from /auth/callback)
// Must be rendered inside a <Suspense> boundary (useSearchParams).
export function LoginNotice() {
  const params = useSearchParams();
  const reason = params.get("reason");
  const error = params.get("error");

  let msg: string | null = null;
  let isError = false;
  if (reason === "expired") {
    msg = "Your session timed out for security. Please sign in again.";
  } else if (error === "confirm") {
    msg = "That link couldn't be confirmed. Please sign in.";
    isError = true;
  }
  if (!msg) return null;

  return (
    <div
      className={
        isError
          ? "mb-4 rounded-[--radius] border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
          : "mb-4 rounded-[--radius] border border-accent/30 bg-accent/5 p-3 text-sm text-ink"
      }
    >
      {msg}
    </div>
  );
}
