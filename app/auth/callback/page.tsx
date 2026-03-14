import { AuthCallbackClient } from "@/components/auth/auth-callback-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type AuthCallbackPageProps = {
  searchParams?: {
    next?: string;
    code?: string;
    token_hash?: string;
    type?: string;
    error?: string;
    error_description?: string;
    error_code?: string;
  };
};

export default function AuthCallbackPage({ searchParams }: AuthCallbackPageProps) {
  const nextPath = searchParams?.next?.startsWith("/") ? searchParams.next : "/dashboard";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.08),_transparent_50%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] px-4 py-12">
      <Card className="w-full max-w-lg border-slate-200/80 bg-white/90 shadow-xl shadow-slate-200/60 backdrop-blur">
        <CardHeader>
          <CardTitle>Completing sign-in</CardTitle>
          <CardDescription>
            InsureFlow is validating the invite and switching this browser into the customer session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthCallbackClient nextPath={nextPath} />
        </CardContent>
      </Card>
    </main>
  );
}
