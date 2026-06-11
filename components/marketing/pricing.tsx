import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";
import { Reveal } from "./reveal";

function Bullet({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-ink">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
        <Check size={12} strokeWidth={3} />
      </span>
      {text}
    </li>
  );
}

export async function Pricing() {
  const d = await getDict();
  const p = d.marketing.pricing;
  return (
    <section id="pricing" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{p.title}</h2>
          <p className="mt-4 text-lg text-muted">{p.body}</p>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-3xl gap-6 md:grid-cols-2">
          <Reveal delay={0.08}>
            <div className="flex h-full flex-col rounded-2xl border border-border bg-surface p-8">
              <h3 className="text-lg font-bold">{p.freeName}</h3>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight">{p.freePrice}</span>
                <span className="text-sm text-muted">{p.freePeriod}</span>
              </p>
              <ul className="mt-6 flex flex-col gap-3">
                <Bullet text={p.freeBullet1} />
                <Bullet text={p.freeBullet2} />
                <Bullet text={p.freeBullet3} />
                <Bullet text={p.freeBullet4} />
              </ul>
              <Link href="/signup" className="mt-8">
                <Button className="w-full" size="lg">
                  {p.freeCta}
                </Button>
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="relative flex h-full flex-col rounded-2xl border border-accent/40 bg-surface p-8 shadow-[0_0_48px_var(--color-accent-glow)]">
              <span className="absolute -top-3 right-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-fg">
                {p.proBadge}
              </span>
              <h3 className="text-lg font-bold">{p.proName}</h3>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight">{p.proPrice}</span>
                <span className="text-sm text-muted">{p.proPeriod}</span>
              </p>
              <ul className="mt-6 flex flex-col gap-3">
                <Bullet text={p.proBullet1} />
                <Bullet text={p.proBullet2} />
                <Bullet text={p.proBullet3} />
                <Bullet text={p.proBullet4} />
                <Bullet text={p.proBullet5} />
              </ul>
              <Link href="/signup" className="mt-8">
                <Button className="w-full" size="lg" variant="outline">
                  {p.proCta}
                </Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
