"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, Settings } from "lucide-react";
import { useDict } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/customers", key: "customers", icon: Users },
  { href: "/jobs", key: "jobs", icon: Briefcase },
  { href: "/settings", key: "settings", icon: Settings },
] as const;

export function AppNav({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "bottom";
}) {
  const pathname = usePathname();
  const d = useDict();
  const bottom = variant === "bottom";
  return (
    <>
      {items.map(({ href, key, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex rounded-(--radius) font-medium transition-colors",
              // Bottom bar: equal-width, icon-over-label, can't overflow.
              // Sidebar: roomy horizontal row.
              bottom
                ? "min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-1 text-center text-xs leading-none"
                : "items-center gap-3 px-3 py-2.5 text-base",
              active
                ? bottom
                  ? "text-accent"
                  : "bg-accent text-accent-fg shadow-[0_0_20px_var(--color-accent-glow)]"
                : "text-charcoal-fg/70 hover:bg-white/10 hover:text-charcoal-fg"
            )}
          >
            <Icon size={bottom ? 24 : 22} />
            {d.nav[key]}
          </Link>
        );
      })}
    </>
  );
}
