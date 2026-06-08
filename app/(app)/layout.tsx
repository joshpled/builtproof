import { redirect } from "next/navigation";
import { Wrench, LogOut } from "lucide-react";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  // If the user has enrolled 2FA but the session is only aal1, force the challenge.
  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel === "aal1") redirect("/mfa");

  return (
    // h-svh (stable small-viewport height) so the mobile browser toolbar
    // showing/hiding doesn't resize the shell and make the bars jump.
    <div className="flex h-svh overflow-hidden">
      {/* Sidebar (desktop) — stays put while content scrolls */}
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto bg-charcoal p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[--radius] bg-surface/10 text-accent">
            <Wrench size={18} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-charcoal-fg">
            Builtproof
          </span>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          <AppNav />
        </nav>
        <div className="mt-4 border-t border-steel/40 pt-4">
          <p className="px-2 text-sm font-semibold text-charcoal-fg">
            {profile.orgs.name}
          </p>
          <p className="px-2 text-sm text-charcoal-fg/50">{profile.full_name}</p>
          <form action={signOut}>
            <button className="mt-2 flex w-full items-center gap-2 rounded-[--radius] px-2 py-1.5 text-base text-charcoal-fg/70 hover:bg-steel hover:text-charcoal-fg">
              <LogOut size={16} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile column: fixed top bar, scrolling middle, fixed bottom nav */}
      <div className="flex w-full min-w-0 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-charcoal px-4 py-3 md:hidden">
          <span className="flex items-center gap-2 text-charcoal-fg">
            <Wrench size={18} className="text-accent" />
            <span className="font-extrabold">Builtproof</span>
          </span>
          <form action={signOut}>
            <button className="text-charcoal-fg/70">
              <LogOut size={18} />
            </button>
          </form>
        </header>

        {/* Mobile bottom nav — shrink-0 so it never compresses; safe-area pad
            keeps it above the iOS home indicator. */}
        <nav className="order-last flex shrink-0 items-stretch border-t border-border bg-charcoal px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
          <AppNav variant="bottom" />
        </nav>

        <main className="flex-1 overflow-y-auto overscroll-contain p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
