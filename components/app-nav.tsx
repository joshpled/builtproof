"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, ListChecks, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/materials", label: "Materials", icon: ListChecks },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-[--radius] px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-accent text-accent-fg"
                : "text-charcoal-fg/70 hover:bg-steel hover:text-charcoal-fg"
            )}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </>
  );
}
