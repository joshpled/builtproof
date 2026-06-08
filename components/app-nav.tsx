"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "bottom";
}) {
  const pathname = usePathname();
  const bottom = variant === "bottom";
  return (
    <>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex rounded-[--radius] font-medium transition-colors",
              // Bottom bar: equal-width, icon-over-label, can't overflow.
              // Sidebar: roomy horizontal row.
              bottom
                ? "min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-1 text-center text-xs leading-none"
                : "items-center gap-3 px-3 py-2.5 text-base",
              active
                ? bottom
                  ? "text-accent"
                  : "bg-accent text-accent-fg"
                : "text-charcoal-fg/70 hover:bg-steel hover:text-charcoal-fg"
            )}
          >
            <Icon size={bottom ? 24 : 22} />
            {label}
          </Link>
        );
      })}
    </>
  );
}
