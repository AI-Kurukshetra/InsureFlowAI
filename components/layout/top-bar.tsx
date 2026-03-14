import { BellRing, ShieldCheck } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { Badge } from "@/components/ui/badge";
import { SessionContext } from "@/types/domain";

export function TopBar({ session }: { session: SessionContext }) {
  return (
    <div className="flex flex-col gap-4 rounded-[2rem] border bg-card/80 p-6 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm text-muted-foreground">Operating Carrier</p>
        <h1 className="text-2xl font-semibold">{session.email}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={session.mfaVerified ? "success" : "warning"}>
          <ShieldCheck className="mr-1 h-3.5 w-3.5" />
          {session.mfaVerified ? "MFA verified" : "MFA required"}
        </Badge>
        <Badge variant="info">{session.role.replaceAll("_", " ")}</Badge>
        <button className="rounded-full border bg-card p-3" type="button">
          <BellRing className="h-4 w-4" />
        </button>
        <LogoutButton />
      </div>
    </div>
  );
}
