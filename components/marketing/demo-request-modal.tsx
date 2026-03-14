"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const demoBenefits = [
  "Walk through policy issuance, endorsements, and renewals.",
  "Review claims intake, evidence handling, and adjuster workflows.",
  "See live role-specific dashboards powered by Supabase data.",
  "Inspect billing-linked claim eligibility and collections controls."
];

function extractMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object") {
    const error = (payload as { error?: { message?: string } }).error;
    if (error?.message) {
      return error.message;
    }
  }

  return fallback;
}

export function DemoRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    workEmail: "",
    company: "",
    role: "Operations Leader",
    teamSize: "51-200",
    timeline: "This quarter",
    notes: "We want to modernize personal auto policy, claims, and billing operations."
  });

  if (!open) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(extractMessage(payload, "Unable to submit demo request."));
      }

      setSuccess("Your demo request has been received. The InsureFlow AI team will follow up shortly.");
      setForm({
        fullName: "",
        workEmail: "",
        company: "",
        role: "Operations Leader",
        teamSize: "51-200",
        timeline: "This quarter",
        notes: "We want to modernize personal auto policy, claims, and billing operations."
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to submit demo request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-8 backdrop-blur-sm">
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl lg:grid-cols-[0.9fr_1.1fr]">
        <div className="bg-[linear-gradient(160deg,#05213b_0%,#0d3e69_58%,#0f766e_100%)] p-8 text-white lg:p-10">
          <button
            aria-label="Close demo request"
            className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
          <Badge className="bg-white/10 text-white" variant="default">
            Get Demo
          </Badge>
          <h2 className="mt-6 text-4xl font-semibold tracking-tight [font-family:var(--font-display)]">
            See the carrier operating model in motion.
          </h2>
          <p className="mt-4 text-base leading-7 text-sky-100/90">
            We will tailor the walkthrough to your policy administration, claims operations, billing control, and producer enablement priorities.
          </p>
          <div className="mt-8 space-y-4">
            {demoBenefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
                <p className="text-sm text-sky-50/90">{benefit}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_65%)] p-8 lg:p-10">
          <h3 className="text-2xl font-semibold text-slate-950 [font-family:var(--font-display)]">Book a guided demo</h3>
          <p className="mt-2 text-sm text-slate-600">
            Share your operating context and we will tailor the walkthrough to the workflows your teams care about most.
          </p>
          <form className="mt-8 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Full name</span>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, fullName: event.target.value }))} required value={form.fullName} />
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Work email</span>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, workEmail: event.target.value }))} required type="email" value={form.workEmail} />
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Company</span>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, company: event.target.value }))} required value={form.company} />
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Role</span>
              <select className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, role: event.target.value }))} value={form.role}>
                <option>Operations Leader</option>
                <option>Claims Executive</option>
                <option>Product Owner</option>
                <option>Innovation Lead</option>
                <option>Distribution Leader</option>
              </select>
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Team size</span>
              <select className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, teamSize: event.target.value }))} value={form.teamSize}>
                <option>1-50</option>
                <option>51-200</option>
                <option>201-500</option>
                <option>500+</option>
              </select>
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-800">Timeline</span>
              <select className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, timeline: event.target.value }))} value={form.timeline}>
                <option>This quarter</option>
                <option>Next quarter</option>
                <option>Within 12 months</option>
                <option>Exploring options</option>
              </select>
            </label>
            <label className="space-y-2 text-sm md:col-span-2">
              <span className="font-medium text-slate-800">What should we focus on?</span>
              <textarea className="min-h-32 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500" onChange={(event) => setForm((value) => ({ ...value, notes: event.target.value }))} value={form.notes} />
            </label>
            <div className="md:col-span-2 flex flex-wrap gap-3 pt-2">
              <Button className="h-12 px-6" disabled={submitting} type="submit">
                {submitting ? "Submitting..." : "Request Demo"}
              </Button>
              <Button onClick={onClose} type="button" variant="outline">
                Cancel
              </Button>
            </div>
            {success ? <p className="md:col-span-2 text-sm text-emerald-600">{success}</p> : null}
            {error ? <p className="md:col-span-2 text-sm text-red-600">{error}</p> : null}
          </form>
        </div>
      </div>
    </div>
  );
}

