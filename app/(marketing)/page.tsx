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

const features = [
  { icon: Users, title: "Customer CRM", body: "Phone numbers, addresses, notes and full job history for every client — repeat work is one tap away." },
  { icon: LayoutDashboard, title: "Job pipeline", body: "See every job's status from lead to paid. Know exactly where each project stands." },
  { icon: Receipt, title: "Proposals, invoices & receipts", body: "Build line-item documents in seconds and hand the customer a clean PDF." },
  { icon: CreditCard, title: "Get paid", body: "Send a payment link or log cash — every dollar tracked against the invoice." },
  { icon: FileSignature, title: "Signed records", body: "Customers sign on-device so you always have a true copy to fall back on." },
  { icon: FolderArchive, title: "File vault", body: "Photos, contracts and receipts stored safely against each job, forever." },
];

const steps = [
  "Add the customer and their job",
  "Send a proposal — they accept and sign",
  "Invoice it, collect payment, log the receipt",
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-charcoal text-charcoal-fg">
        <div className="mx-auto max-w-6xl px-4 py-24 text-center">
          <span className="label-industrial text-accent">For handymen &amp; the trades</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Proposals, invoices, and receipts —{" "}
            <span className="text-accent">built proof.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-charcoal-fg/70">
            Track customers and jobs, send professional paperwork, collect payment,
            and keep a signed record of every deal. One app. Phone, tablet, and web.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto">
                Start free <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full border-steel bg-transparent text-charcoal-fg hover:bg-steel sm:w-auto">
                Sign in
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-sm text-charcoal-fg/50">No credit card required.</p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          Everything your back office needs
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted">
          Stop juggling notebooks, texts, and spreadsheets. Run the whole job from one place.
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
          <h2 className="text-center text-3xl font-bold tracking-tight">From handshake to paid</h2>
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
          Ready to look like the pro you are?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Set up your business in under a minute and send your first proposal today.
        </p>
        <Link href="/signup" className="mt-8 inline-block">
          <Button size="lg">
            Start free <ArrowRight size={18} />
          </Button>
        </Link>
      </section>
    </>
  );
}
