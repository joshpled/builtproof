import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";
import { Reveal } from "./reveal";

export async function FinalCta() {
  const d = await getDict();
  const c = d.marketing.cta;
  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-4">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-accent/30 bg-surface px-6 py-16 text-center md:py-20">
            <div aria-hidden className="absolute inset-0 bg-hero-glow" />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-6">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">{c.title}</h2>
              <p className="text-lg text-muted">{c.body}</p>
              <Link href="/signup">
                <Button size="lg" className="shadow-[0_0_36px_var(--color-accent-glow)]">
                  {c.button}
                  <ArrowRight size={18} />
                </Button>
              </Link>
              <p className="text-sm text-muted">{c.note}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
