import Link from "next/link";
import { Eye } from "lucide-react";
import { getDict } from "@/lib/i18n/server";

/* Persistent strip shown to the shared demo session: sets expectations
   (read-only) and keeps a signup path one tap away on every screen. */
export async function DemoBanner() {
  const d = await getDict();
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 bg-accent px-4 py-2 text-sm font-semibold text-accent-fg">
      <span className="flex min-w-0 items-center gap-2">
        <Eye size={16} className="shrink-0" />
        <span className="truncate">{d.demo.banner}</span>
      </span>
      <Link
        href="/signup"
        className="shrink-0 rounded-full bg-chrome px-3 py-1 text-xs font-bold text-charcoal-fg transition-opacity hover:opacity-85"
      >
        {d.demo.bannerCta}
      </Link>
    </div>
  );
}
