import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { BrandMark, Logo } from "@/components/brand/logo";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { isUnlocked, isFullAuthValid } from "@/lib/pin-lock";
import { signOut } from "@/app/auth/actions";
import { AppNav } from "@/components/app-nav";
import { DemoBanner } from "@/components/demo-banner";
import { LanguageToggle } from "@/components/language-toggle";
import { UnlockKeepalive } from "@/components/unlock-keepalive";
import { isDemoSession } from "@/lib/demo";
import { getDict } from "@/lib/i18n/server";
import { getTheme } from "@/lib/theme-server";
import { cn } from "@/lib/utils";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const d = await getDict();
  const demo = await isDemoSession();
  const theme = await getTheme(profile.preferred_theme);

  // 7-day full-relogin backstop (Supabase session time-box is Pro-only, so enforce here).
  if (!(await isFullAuthValid(profile.id))) redirect("/auth/reauth");

  // If the user has enrolled 2FA but the session is only aal1, force the challenge.
  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel === "aal1") redirect("/mfa");

  // Quick-unlock gate: if the user set a PIN and isn't currently unlocked, lock the
  // screen (the session stays valid — see /lock). Mirrors the 2FA gate above.
  const { data: hasPin } = await supabase.rpc("has_user_pin");
  if (hasPin && !(await isUnlocked(profile.id))) redirect("/lock");

  return (
    // h-svh (stable small-viewport height) so the mobile browser toolbar
    // showing/hiding doesn't resize the shell and make the bars jump.
    // bg-bg/text-ink live here (not on body) so the user's theme scope paints
    // the whole shell; marketing and /sign keep their own fixed themes.
    <div className={cn("flex h-svh overflow-hidden bg-bg text-ink", theme === "dark" && "theme-dark")}>
      {/* Keeps the 15-min unlock window alive while the user is active. */}
      {hasPin && <UnlockKeepalive />}
      {/* Sidebar (desktop) — stays put while content scrolls */}
      {/* border-r keeps the chrome sidebar legible against the near-black dark bg */}
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-chrome p-4 md:flex">
        <div className="mb-6 px-2">
          <Logo
            chipClassName="bg-white/10"
            textClassName="text-xl text-charcoal-fg"
          />
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          <AppNav />
        </nav>
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="mb-3 px-2 text-charcoal-fg">
            <LanguageToggle />
          </div>
          <p className="px-2 text-sm font-semibold text-charcoal-fg">
            {profile.orgs.name}
          </p>
          <p className="px-2 text-sm text-charcoal-fg/50">{profile.full_name}</p>
          <form action={signOut}>
            <button className="mt-2 flex w-full items-center gap-2 rounded-(--radius) px-2 py-1.5 text-base text-charcoal-fg/70 transition-colors hover:bg-white/10 hover:text-charcoal-fg">
              <LogOut size={16} /> {d.common.signOut}
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile column: fixed top bar, scrolling middle, fixed bottom nav */}
      <div className="flex w-full min-w-0 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-chrome px-4 py-3 md:hidden">
          <span className="flex items-center gap-2 text-charcoal-fg">
            <BrandMark className="h-[18px] w-[18px] text-accent" />
            <span className="font-extrabold">Builtproof</span>
          </span>
          <div className="flex items-center gap-3 text-charcoal-fg">
            <LanguageToggle />
            <form action={signOut}>
              <button className="text-charcoal-fg/70" aria-label={d.common.signOut}>
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </header>

        {/* Mobile bottom nav — shrink-0 so it never compresses; safe-area pad
            keeps it above the iOS home indicator. */}
        <nav className="order-last flex shrink-0 items-stretch border-t border-white/10 bg-chrome px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
          <AppNav variant="bottom" />
        </nav>

        {demo && <DemoBanner />}
        <main className="flex-1 overflow-y-auto overscroll-contain p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
