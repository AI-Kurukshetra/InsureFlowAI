"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

function readHashParams() {
  const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
  return new URLSearchParams(hash);
}

function readSearchParams() {
  return new URLSearchParams(window.location.search);
}

function buildLoginErrorUrl(message: string) {
  const url = new URL("/login", window.location.origin);
  url.searchParams.set("error", message);
  return url.toString();
}

export function AuthCallbackClient({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("Validating invite...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const supabase = createBrowserSupabaseClient();
      const hashParams = readHashParams();
      const searchParams = readSearchParams();
      const hashError = hashParams.get("error") || searchParams.get("error");
      const hashErrorDescription = hashParams.get("error_description") || searchParams.get("error_description");
      const code = searchParams.get("code");
      const tokenHash = searchParams.get("token_hash");
      const type = (searchParams.get("type") || hashParams.get("type")) as EmailOtpType | null;
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      try {
        if (hashError) {
          throw new Error(hashErrorDescription || hashError);
        }

        await supabase.auth.signOut();

        if (accessToken && refreshToken) {
          setMessage("Restoring invite session...");
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

          if (setSessionError) {
            throw setSessionError;
          }
        } else if (code) {
          setMessage("Exchanging invite code...");
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw exchangeError;
          }
        } else if (tokenHash && type) {
          setMessage("Verifying invite token...");
          const { error: verifyError } = await supabase.auth.verifyOtp({
            type,
            token_hash: tokenHash
          });
          if (verifyError) {
            throw verifyError;
          }
        } else {
          throw new Error("Invite token missing or expired.");
        }

        if (!active) {
          return;
        }

        window.history.replaceState({}, "", nextPath);
        router.replace(nextPath);
        router.refresh();
      } catch (caughtError) {
        if (!active) {
          return;
        }

        const messageText = caughtError instanceof Error ? caughtError.message : "Failed to accept invite.";
        setError(messageText);
        setTimeout(() => {
          window.location.assign(buildLoginErrorUrl(messageText));
        }, 1500);
      }
    }

    completeAuth();

    return () => {
      active = false;
    };
  }, [nextPath, router]);

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  return <p className="text-sm text-muted-foreground">{message}</p>;
}
