"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type LoginFormProps = {
  nextPath: string;
};

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const result = await response.json();

      if (!response.ok) {
        const message =
          typeof result?.error === "string"
            ? result.error
            : typeof result?.message === "string"
              ? result.message
              : "Authentication failed.";

        setError(message);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : "Unexpected login error.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="block space-y-2 text-sm">
        <span className="font-medium text-foreground">Email</span>
        <input
          autoComplete="email"
          className="w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none ring-0 transition focus:border-slate-900"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@velocityinsurance.com"
          required
          type="email"
          value={email}
        />
      </label>
      <label className="block space-y-2 text-sm">
        <span className="font-medium text-foreground">Password</span>
        <input
          autoComplete="current-password"
          className="w-full rounded-2xl border bg-background px-4 py-3 text-foreground outline-none ring-0 transition focus:border-slate-900"
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          required
          type="password"
          value={password}
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button className="w-full" disabled={submitting} type="submit">
        {submitting ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
