import { ChevronDown } from "lucide-react";
import { getDict } from "@/lib/i18n/server";
import { Reveal } from "./reveal";

/* Native <details>/<summary> accordion — accessible and zero client JS. */
export async function Faq() {
  const d = await getDict();
  const f = d.marketing.faq;
  const items = [
    { q: f.q1, a: f.a1 },
    { q: f.q2, a: f.a2 },
    { q: f.q3, a: f.a3 },
    { q: f.q4, a: f.a4 },
    { q: f.q5, a: f.a5 },
    { q: f.q6, a: f.a6 },
  ];
  return (
    <section id="faq" className="scroll-mt-20">
      <div className="mx-auto max-w-3xl px-4 py-20 md:py-28">
        <Reveal className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{f.title}</h2>
        </Reveal>
        <div className="mt-10 flex flex-col gap-3">
          {items.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.05}>
              <details className="group rounded-xl border border-border bg-surface transition-colors open:border-accent/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown
                    size={18}
                    className="shrink-0 text-muted transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
