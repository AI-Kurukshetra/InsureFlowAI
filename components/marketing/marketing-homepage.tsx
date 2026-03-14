"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bot,
  BrainCircuit,
  Building2,
  CarFront,
  ChevronRight,
  CircleDollarSign,
  FileSpreadsheet,
  Radar,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";
import { DemoRequestModal } from "@/components/marketing/demo-request-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const navigation = [
  { label: "Platform", href: "#platform" },
  { label: "Workflows", href: "#workflows" },
  { label: "Intelligence", href: "#intelligence" },
  { label: "Security", href: "#security" },
  { label: "Reports", href: "#reports" }
];

const heroStats = [
  { label: "Carrier teams live in one command layer", value: "Policy, claims, billing, AI" },
  { label: "Operational visibility", value: "Role-specific dashboards" },
  { label: "Implementation style", value: "Cloud-native SaaS architecture" }
];

const platformCards = [
  {
    icon: CarFront,
    title: "Policy administration built for speed",
    description:
      "Move from quote to bind, endorsement, renewal, billing, and document servicing without forcing your operations teams across disconnected tools."
  },
  {
    icon: BrainCircuit,
    title: "Claims orchestration with AI support",
    description:
      "Give adjusters structured claim summaries, fraud signals, evidence access, and a clean queue for review and disposition."
  },
  {
    icon: CircleDollarSign,
    title: "Billing controls tied to eligibility",
    description:
      "Connect invoice state to policy servicing and claims eligibility so revenue integrity is enforced inside the workflow, not after the fact."
  }
];

const workflowCards = [
  {
    eyebrow: "Distribution",
    title: "Agent-led acquisition",
    description: "Create policyholders, issue personal auto policies, attach vehicles and drivers, and generate invoices at the point of policy creation."
  },
  {
    eyebrow: "Service",
    title: "Customer self-service",
    description: "Let policyholders review coverage, settle invoices, upload evidence, and submit claims through a clean account experience."
  },
  {
    eyebrow: "Operations",
    title: "Claims resolution",
    description: "Move from intake to review with structured fraud scoring, evidence visibility, and role-governed status updates for adjusters."
  }
];

const intelligenceCards = [
  {
    icon: Bot,
    title: "Claim summarization",
    description: "Turn unstructured incident narratives into usable operational summaries with damage type, severity, likely cause, and next action guidance."
  },
  {
    icon: Radar,
    title: "Fraud detection heuristics",
    description: "Surface suspicious patterns using claim amount, prior frequency, policy age, and driver history before the claim reaches payment."
  },
  {
    icon: BarChart3,
    title: "Decision-ready dashboards",
    description: "Give every role the right metrics: policy volume for agents, personal account status for customers, and queue pressure for adjusters."
  }
];

const securityCards = [
  {
    title: "Tenant isolation by design",
    description: "Supabase Row Level Security enforces carrier boundaries so every tenant sees only its own operational data."
  },
  {
    title: "Role-aware access paths",
    description: "Admins, agents, adjusters, and policyholders each see only the workflows and screens relevant to their responsibilities."
  },
  {
    title: "Traceable operational history",
    description: "Policy changes, claims handling, document activity, and billing actions stay attached to business records for reviewability."
  }
];

const reportCards = [
  {
    icon: FileSpreadsheet,
    title: "Policy Performance Report",
    description: "Track active policy growth, premium movement, and renewal activity over time."
  },
  {
    icon: Building2,
    title: "Claims Activity Report",
    description: "Monitor intake volume, status distribution, fraud pressure, and adjuster throughput."
  },
  {
    icon: UsersRound,
    title: "Revenue Collection Report",
    description: "See invoice performance, payment collection progress, and billing exposure by portfolio."
  }
];

const proofPoints = [
  "Designed for personal auto carriers that want modern servicing without enterprise bloat.",
  "Combines policy, claims, billing, reporting, and documents in one coherent operating surface.",
  "Supports role-specific workflows instead of forcing every team through the same generic dashboard."
];

export function MarketingHomepage() {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f4f8fb_0%,#ffffff_18%,#ecf7f7_100%)] text-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-4 lg:px-8">
          <Link className="flex items-center gap-3" href="/">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#0f766e_0%,#0369a1_100%)] text-white shadow-lg shadow-sky-200/70">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight">InsureFlow AI</p>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Personal Auto Core Platform</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 lg:flex">
            {navigation.map((item) => (
              <a key={item.href} className="text-sm font-medium text-slate-600 transition hover:text-slate-950" href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Button asChild className="hidden sm:inline-flex" variant="ghost">
              <Link href="/login">Login</Link>
            </Button>
            <Button className="h-11 rounded-full px-6" onClick={() => setDemoOpen(true)} size="lg">
              Get Demo
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[32rem] bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.18),transparent_30%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.18),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(255,255,255,0))]" />
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
          <div>
            <Badge className="rounded-full bg-sky-100 px-4 py-1 text-sky-800 hover:bg-sky-100" variant="info">
              Modern core operations for personal auto carriers
            </Badge>
            <h1 className="mt-6 max-w-4xl text-5xl font-semibold leading-tight tracking-tight text-slate-950 [font-family:var(--font-display)] sm:text-6xl">
              Run policy, claims, billing, and producer operations from one modern carrier command center.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              InsureFlow AI gives carriers a sharper operating model: clean policy administration, claims workflows with intelligence built in, billing tied to eligibility, and dashboards tailored to each role.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button className="h-12 rounded-full px-6" onClick={() => setDemoOpen(true)} size="lg">
                Request a guided demo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button asChild className="h-12 rounded-full px-6" size="lg">
                <Link href="/login">Open platform login</Link>
              </Button>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {heroStats.map((stat) => (
                <Card key={stat.label} className="rounded-3xl border-white/70 bg-white/80 shadow-[0_24px_80px_-48px_rgba(15,23,42,0.45)] backdrop-blur">
                  <CardContent className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{stat.label}</p>
                    <p className="mt-3 text-sm font-semibold text-slate-900">{stat.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[2rem] border border-slate-200/80 bg-slate-950 p-4 shadow-[0_32px_120px_-52px_rgba(2,8,23,0.85)]">
              <div className="rounded-[1.5rem] border border-white/10 bg-[linear-gradient(160deg,#031525_0%,#07355a_55%,#0f766e_100%)] p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.26em] text-sky-100/80">Operations cockpit</p>
                    <h2 className="mt-2 text-2xl font-semibold [font-family:var(--font-display)]">Carrier-wide visibility without clutter</h2>
                  </div>
                  <Badge className="border-white/15 bg-white/10 text-white">
                    Live
                  </Badge>
                </div>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-white/10 bg-white/8 p-5">
                    <p className="text-sm text-sky-100/70">Active policies</p>
                    <p className="mt-3 text-4xl font-semibold">12.8k</p>
                    <p className="mt-2 text-sm text-emerald-300">+8.4% month over month</p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/8 p-5">
                    <p className="text-sm text-sky-100/70">Claims awaiting review</p>
                    <p className="mt-3 text-4xl font-semibold">146</p>
                    <p className="mt-2 text-sm text-amber-300">Adjuster queue by severity</p>
                  </div>
                </div>
                <div className="mt-4 rounded-3xl border border-white/10 bg-white/8 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-sky-100/70">Executive snapshot</p>
                      <p className="mt-2 text-lg font-semibold">Premium, billing, claims, producer performance, and fraud signals in one place</p>
                    </div>
                    <Button className="rounded-full border-white/15 bg-white/10 text-white hover:bg-white/20" onClick={() => setDemoOpen(true)}>
                      See the demo
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-6 lg:px-8">
        <div className="grid gap-4 rounded-[2rem] border border-slate-200 bg-white/80 p-6 shadow-[0_30px_80px_-60px_rgba(15,23,42,0.65)] backdrop-blur lg:grid-cols-3">
          {proofPoints.map((point) => (
            <div key={point} className="flex items-start gap-3 rounded-3xl border border-slate-200/80 bg-slate-50/90 p-5">
              <BadgeCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
              <p className="text-sm leading-7 text-slate-600">{point}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 lg:px-8" id="platform">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-700">Platform</p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">A cleaner operating model for carrier teams.</h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            InsureFlow AI is structured as a carrier platform, not a collection of point features. Policy service, claims handling, billing, reporting, and documents stay connected across the same operating surface.
          </p>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {platformCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title} className="rounded-[2rem] border-slate-200/80 bg-white shadow-[0_28px_80px_-58px_rgba(15,23,42,0.8)]">
                <CardContent className="p-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-6 text-2xl font-semibold tracking-tight [font-family:var(--font-display)]">{card.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{card.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-950 text-white" id="workflows">
        <div className="mx-auto w-full max-w-7xl px-6 py-20 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-300">Workflows</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">Built around the operating sequence carriers actually run.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-300">
              Move from acquisition through servicing, claims, and collections with role-specific dashboards instead of generic admin screens.
            </p>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {workflowCards.map((card, index) => (
              <div key={card.title} className="rounded-[2rem] border border-white/10 bg-white/5 p-8 backdrop-blur">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">0{index + 1} {card.eyebrow}</p>
                <h3 className="mt-5 text-2xl font-semibold [font-family:var(--font-display)]">{card.title}</h3>
                <p className="mt-4 text-sm leading-7 text-slate-300">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 lg:px-8" id="intelligence">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-emerald-700">Intelligence</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">Operational AI that helps teams move faster, not click more.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              The platform is built to support claims summarization, fraud heuristics, and role-aware reporting without forcing operations teams to interpret black-box outputs.
            </p>
            <div className="mt-8 rounded-[2rem] border border-emerald-200 bg-emerald-50 p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-700">Why this matters</p>
              <p className="mt-3 text-sm leading-7 text-slate-700">
                Better operational tooling shortens the time between an event happening and the right person being able to act on it with confidence.
              </p>
            </div>
          </div>
          <div className="grid gap-6">
            {intelligenceCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.title} className="rounded-[2rem] border-slate-200/80 bg-white">
                  <CardContent className="flex gap-5 p-7">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight [font-family:var(--font-display)]">{card.title}</h3>
                      <p className="mt-3 text-sm leading-7 text-slate-600">{card.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 lg:px-8" id="security">
        <div className="rounded-[2.25rem] border border-slate-200 bg-[linear-gradient(135deg,#f8fafc_0%,#ecfeff_100%)] p-8 lg:p-10">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-700">Security & governance</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">Strong separation, clear accountability, and less operational drift.</h2>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {securityCards.map((card) => (
              <div key={card.title} className="rounded-[1.75rem] border border-slate-200 bg-white/85 p-6 shadow-[0_24px_70px_-56px_rgba(15,23,42,0.85)]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight [font-family:var(--font-display)]">{card.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 lg:px-8" id="reports">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Reports</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">Business intelligence that matches the way carrier teams measure performance.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              Give executives, operators, and producers the right picture of the business without asking them to assemble it from spreadsheets and status calls.
            </p>
          </div>
          <Button className="h-12 rounded-full px-6" onClick={() => setDemoOpen(true)} size="lg">
            Explore reporting walkthrough
          </Button>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {reportCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title} className="rounded-[2rem] border-slate-200/80 bg-white">
                <CardContent className="p-7">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-2xl font-semibold tracking-tight [font-family:var(--font-display)]">{card.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{card.description}</p>
                  <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
                    View reporting concept
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-20 lg:px-8">
        <div className="rounded-[2.5rem] bg-[linear-gradient(135deg,#041a2c_0%,#0b3150_45%,#0f766e_100%)] px-8 py-10 text-white lg:px-12 lg:py-14">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200">Ready to explore</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">A sharper digital experience for carrier teams and policyholders.</h2>
              <p className="mt-4 max-w-2xl text-base leading-8 text-sky-100/90">
                If you want a modern insurtech operating layer instead of another static brochure site, start with the live platform, role-based dashboards, and workflow-connected servicing model.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 lg:justify-end">
              <Button asChild className="h-12 rounded-full border-white/15 bg-white text-slate-950 hover:bg-slate-100" size="lg">
                <Link href="/login">Login to platform</Link>
              </Button>
              <Button className="h-12 rounded-full border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => setDemoOpen(true)} size="lg">
                Get Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white/80">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>InsureFlow AI for personal auto carriers.</p>
          <div className="flex flex-wrap items-center gap-5">
            {navigation.map((item) => (
              <a key={item.href} className="transition hover:text-slate-900" href={item.href}>
                {item.label}
              </a>
            ))}
            <Link className="transition hover:text-slate-900" href="/login">
              Login
            </Link>
          </div>
        </div>
      </footer>

      <DemoRequestModal onClose={() => setDemoOpen(false)} open={demoOpen} />
    </main>
  );
}




