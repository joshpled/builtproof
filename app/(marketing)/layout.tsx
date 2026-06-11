import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/language-toggle";
import { getDict } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const d = await getDict();
  // Absolute paths so the anchors also work from /login and /signup.
  const nav = [
    { href: "/#features", label: d.marketing.nav.features },
    { href: "/#tour", label: d.marketing.nav.demo },
    { href: "/#pricing", label: d.marketing.nav.pricing },
    { href: "/#faq", label: d.marketing.nav.faq },
  ];
  return (
    <div className="theme-dark flex min-h-dvh flex-col bg-bg text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="shrink-0">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle className="mr-1" />
            {/* Sign-in collapses on phones; the signup CTA never does. */}
            <Link href="/login" className="hidden sm:block">
              <Button variant="ghost" size="sm">
                {d.auth.signIn}
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">{d.auth.startFree}</Button>
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center">
          <Logo />
          <p className="text-sm text-muted">
            {t(d.shell.footer, { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </div>
  );
}
