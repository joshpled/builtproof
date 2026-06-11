import Link from "next/link";
import { ArrowRight, Check, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDict, getLocale } from "@/lib/i18n/server";
import { startDemo } from "@/app/(marketing)/demo-actions";
import { demoEnabled } from "@/lib/demo";
import { HeroMockup } from "./hero-mockup";

/* Headline column is server-rendered with CSS-only entrances so the LCP text
   needs no JS; the animated phone is the only client island in the hero. */
export async function Hero() {
  const d = await getDict();
  const locale = await getLocale();
  const h = d.marketing.hero;
  const points = [h.point1, h.point2, h.point3];
  return (
    <section className="bg-hero-glow">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 md:grid-cols-[1.1fr_0.9fr] md:pb-28 md:pt-24">
        <div className="flex flex-col items-start gap-6">
          <span
            className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm font-semibold text-accent"
            style={{ animationDelay: "0ms" }}
          >
            {h.badge}
          </span>
          <h1
            className="animate-fade-in-up text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl"
            style={{ animationDelay: "80ms" }}
          >
            {h.title1}
            <br />
            <span className="text-gradient-accent">{h.title2}</span>
          </h1>
          <p
            className="animate-fade-in-up max-w-xl text-lg text-muted"
            style={{ animationDelay: "160ms" }}
          >
            {h.body}
          </p>
          <div
            className="animate-fade-in-up flex flex-wrap items-center gap-3"
            style={{ animationDelay: "240ms" }}
          >
            <Link href="/signup">
              <Button size="lg" className="shadow-[0_0_28px_var(--color-accent-glow)]">
                {h.ctaPrimary}
                <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="#tour">
              <Button size="lg" variant="outline">
                {h.ctaSecondary}
              </Button>
            </Link>
            {demoEnabled() && (
              <form action={startDemo}>
                <Button size="lg" variant="ghost">
                  <MonitorPlay size={18} />
                  {d.demo.tryDemo}
                </Button>
              </form>
            )}
          </div>
          <p
            className="animate-fade-in-up text-sm text-muted"
            style={{ animationDelay: "300ms" }}
          >
            {h.note}
          </p>
          <ul
            className="animate-fade-in-up flex flex-col gap-2 border-t border-border pt-5"
            style={{ animationDelay: "360ms" }}
          >
            {points.map((point) => (
              <li key={point} className="flex items-center gap-2 text-sm text-ink">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <Check size={12} strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="animate-scale-in" style={{ animationDelay: "200ms" }}>
          <HeroMockup key={locale} />
        </div>
      </div>
    </section>
  );
}
