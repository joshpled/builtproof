import {
  CreditCard,
  FileSignature,
  FileText,
  FolderArchive,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";
import { getDict } from "@/lib/i18n/server";
import { Reveal } from "./reveal";

export async function Features() {
  const d = await getDict();
  const f = d.marketing.features;
  const cards: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: Users, title: f.crmTitle, body: f.crmBody },
    { icon: LayoutDashboard, title: f.pipelineTitle, body: f.pipelineBody },
    { icon: FileText, title: f.docsTitle, body: f.docsBody },
    { icon: CreditCard, title: f.payTitle, body: f.payBody },
    { icon: FileSignature, title: f.signTitle, body: f.signBody },
    { icon: FolderArchive, title: f.vaultTitle, body: f.vaultBody },
  ];
  return (
    <section id="features" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{f.title}</h2>
          <p className="mt-4 text-lg text-muted">{f.body}</p>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, i) => (
            <Reveal key={card.title} delay={i * 0.07}>
              <div className="group h-full rounded-xl border border-border bg-surface p-6 transition-colors hover:border-accent/40">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/10 text-accent transition-transform group-hover:scale-110">
                  <card.icon size={22} />
                </span>
                <h3 className="mt-4 text-lg font-bold">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
