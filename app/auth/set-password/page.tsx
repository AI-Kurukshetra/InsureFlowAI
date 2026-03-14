import { SetPasswordForm } from "@/components/auth/set-password-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.08),_transparent_50%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] px-4 py-12">
      <Card className="w-full max-w-lg border-slate-200/80 bg-white/90 shadow-xl shadow-slate-200/60 backdrop-blur">
        <CardHeader>
          <CardTitle>Create your password</CardTitle>
          <CardDescription>
            Finish your InsureFlow invite by creating a password for your customer account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SetPasswordForm />
        </CardContent>
      </Card>
    </main>
  );
}
