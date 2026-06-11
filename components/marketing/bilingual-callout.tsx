import { getDict } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatCurrency } from "@/lib/utils";
import {
  demoCustomer,
  demoDocNumber,
  demoLines,
  demoTotalCents,
} from "@/lib/marketing/demo-fixtures";
import { Reveal } from "./reveal";

/* The same proposal rendered in both languages, side by side — fixed light
   colors on purpose: these depict customer-facing documents, not themed UI. */
function MiniDoc({ lang, caption }: { lang: "en" | "es"; caption: string }) {
  const mk = dictionaries[lang].marketing.mockup;
  return (
    <figure className="flex flex-col gap-3">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xl shadow-black/30">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-bold text-zinc-900">
            {mk.proposal} #{demoDocNumber}
          </p>
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-zinc-600">
            {lang}
          </span>
        </div>
        <p className="mt-0.5 text-[10px] text-zinc-500">
          {demoCustomer} · {mk.job}
        </p>
        <div className="mt-3 flex flex-col gap-1.5">
          {demoLines.map((line) => (
            <div key={line.key} className="flex justify-between text-[11px] text-zinc-700">
              <span className="truncate pr-2">{mk[line.key]}</span>
              <span className="font-semibold tabular-nums text-zinc-900">
                {formatCurrency(line.cents, lang)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-zinc-200 pt-2 text-[13px] font-bold text-zinc-900">
          <span>{mk.total}</span>
          <span className="tabular-nums">{formatCurrency(demoTotalCents, lang)}</span>
        </div>
      </div>
      <figcaption className="text-center text-sm text-muted">{caption}</figcaption>
    </figure>
  );
}

export async function BilingualCallout() {
  const d = await getDict();
  const b = d.marketing.bilingual;
  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <div className="rounded-3xl border border-border bg-surface bg-section-glow px-6 py-12 md:px-12 md:py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm font-bold tracking-widest text-accent">
              {b.badge}
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">{b.title}</h2>
            <p className="mt-4 text-lg text-muted">{b.body}</p>
          </Reveal>
          <div className="mx-auto mt-10 grid max-w-3xl gap-6 sm:grid-cols-2">
            <Reveal delay={0.1}>
              <MiniDoc lang="en" caption={b.captionEn} />
            </Reveal>
            <Reveal delay={0.22}>
              <MiniDoc lang="es" caption={b.captionEs} />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
