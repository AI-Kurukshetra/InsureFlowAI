import Link from "next/link";
import { ArrowLeft, BadgeCheck, LockKeyhole, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type LoginPageProps = {
  searchParams?: {
    next?: string;
  };
};

const platformHighlights = [
  "Role-specific dashboards for admins, agents, adjusters, and policyholders.",
  "Connected policy, claims, billing, and document workflows.",
  "RLS-backed tenant isolation with Supabase authentication."
];

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const nextPath = searchParams?.next?.startsWith("/") ? searchParams.next : "/dashboard";

  return (
    <main className="min-h-screen bg-[linear-gradient(135deg,#041726_0%,#0a2f4c_38%,#ecfdf5_38%,#f8fafc_100%)] px-4 py-8 lg:px-6 lg:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] w-full max-w-7xl overflow-hidden rounded-[2rem] border border-white/40 bg-white/70 shadow-[0_40px_120px_-56px_rgba(15,23,42,0.7)] backdrop-blur lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.18),transparent_30%),linear-gradient(165deg,#031525_0%,#0a3150_52%,#0f766e_100%)] p-8 text-white lg:p-12">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.03))]" />
          <div className="relative z-10">
            <Link className="inline-flex items-center gap-2 text-sm font-medium text-sky-100/90 transition hover:text-white" href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to website
            </Link>
            <Badge className="mt-8 rounded-full border-white/15 bg-white/10 px-4 py-1 text-white">
              Secure carrier workspace
            </Badge>
            <h1 className="mt-6 max-w-xl text-5xl font-semibold tracking-tight [font-family:var(--font-display)]">
              Sign in to the operating system behind modern personal auto insurance.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-sky-100/90">
              Access role-specific dashboards, policy servicing, claims processing, billing operations, and policyholder workflows from a single secure workspace.
            </p>
            <div className="mt-10 grid gap-4">
              {platformHighlights.map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/6 px-4 py-4">
                  <BadgeCheck className="mt-0.5 h-5 w-5 text-emerald-300" />
                  <p className="text-sm text-sky-50/90">{item}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative z-10 mt-10 rounded-[1.75rem] border border-white/10 bg-white/8 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <Sparkles className="h-5 w-5 text-cyan-200" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">InsureFlow AI</p>
                <p className="text-xs uppercase tracking-[0.24em] text-sky-100/70">Policy, claims, billing, intelligence</p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)] p-6 lg:p-10">
          <Card className="w-full rounded-[2rem] border-slate-200/80 bg-white shadow-[0_24px_80px_-56px_rgba(15,23,42,0.55)]">
            <CardContent className="p-8 lg:p-10">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                  <LockKeyhole className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Platform access</p>
                  <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950 [font-family:var(--font-display)]">Login</h2>
                </div>
              </div>
              <p className="mt-5 text-sm leading-7 text-slate-600">
                Sign in with your assigned account to access your policy, claims, billing, and operational workspace.
              </p>
              <div className="mt-8">
                <LoginForm nextPath={nextPath} />
              </div>
              <p className="mt-5 text-sm text-slate-500">
                Need a guided walkthrough instead of platform access? Return to the website and use <span className="font-medium text-slate-700">Get Demo</span>.
              </p>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}


