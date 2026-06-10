import Link from "next/link";
import { Wrench } from "lucide-react";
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
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[--radius] bg-charcoal text-accent">
              <Wrench size={18} />
            </span>
            <span className="text-lg font-extrabold tracking-tight">Builtproof</span>
          </Link>
          <nav className="flex items-center gap-2">
            <LanguageToggle className="mr-1" />
            <Link href="/login">
              <Button variant="ghost" size="sm">{d.auth.signIn}</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">{d.auth.startFree}</Button>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        {t(d.shell.footer, { year: new Date().getFullYear() })}
      </footer>
    </div>
  );
}
