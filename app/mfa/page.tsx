import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MfaChallenge } from "@/components/mfa-challenge";
import { getTheme } from "@/lib/theme-server";
import { cn } from "@/lib/utils";

export default async function MfaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Already at the highest level → nothing to do.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal2" || aal?.nextLevel !== "aal2") {
    redirect("/dashboard");
  }

  // Outside the (app) group, so apply the user's theme scope here too.
  const theme = await getTheme();
  return (
    <div className={cn("min-h-svh bg-bg text-ink", theme === "dark" && "theme-dark")}>
      <MfaChallenge />
    </div>
  );
}
