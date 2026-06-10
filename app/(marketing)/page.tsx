import Link from "next/link";
import {
  FileSignature,
  Users,
  Receipt,
  CreditCard,
  FolderArchive,
  LayoutDashboard,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export default async function LandingPage() {
  const d = await getDict();

  const features = [
    { icon: Users, title: d.marketing.featCrmTitle, body: d.marketing.featCrmBody },
    { icon: LayoutDashboard, title: d.marketing.featPipelineTitle, body: d.marketing.featPipelineBody },
    { icon: Receipt, title: d.marketing.featDocsTitle, body: d.marketing.featDocsBody },
    { icon: CreditCard, title: d.marketing.featPayTitle, body: d.marketing.featPayBody },
    { icon: FileSignature, title: d.marketing.featSignTitle, body: d.marketing.featSignBody },
    { icon: FolderArchive, title: d.marketing.featVaultTitle, body: d.marketing.featVaultBody },
  ];

  const steps = [d.marketing.step1, d.marketing.step2, d.marketing.step3];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-charcoal text-charcoal-fg">
        <div className="mx-auto max-w-6xl px-4 py-24 text-center">
          <span className="label-industrial text-accent">{d.marketing.forTrades}</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            {d.marketing.heroTitlePre}{" "}
            <span className="text-accent">{d.marketing.heroTitleAccent}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-charcoal-fg/70">
            {d.marketing.heroBody}
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto">
                {d.auth.startFree} <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full border-steel bg-transparent text-charcoal-fg hover:bg-steel sm:w-auto">
                {d.auth.signIn}
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-sm text-charcoal-fg/50">{d.marketing.noCreditCard}</p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          {d.marketing.featuresTitle}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted">
          {d.marketing.featuresBody}
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-[--radius] border border-border bg-surface p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-[--radius] bg-accent/10 text-accent">
                <Icon size={22} />
              </span>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-4xl px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">{d.marketing.howTitle}</h2>
          <div className="mt-10 space-y-4">
            {steps.map((step, i) => (
              <div key={step} className="flex items-center gap-4 rounded-[--radius] border border-border bg-bg p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal text-sm font-bold text-accent">
                  {i + 1}
                </span>
                <p className="font-medium">{step}</p>
                <CheckCircle2 className="ml-auto text-success" size={20} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          {d.marketing.ctaTitle}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">{d.marketing.ctaBody}</p>
        <Link href="/signup" className="mt-8 inline-block">
          <Button size="lg">
            {d.auth.startFree} <ArrowRight size={18} />
          </Button>
        </Link>
      </section>
    </>
  );
}
