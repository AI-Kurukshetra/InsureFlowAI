import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { rolePermissions } from "@/lib/auth/rbac";

export default function SettingsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Security and platform controls</CardTitle>
        <CardDescription>RBAC, MFA, audit logging, and tenant-aware document storage configuration.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(rolePermissions).map(([role, permissions]) => (
          <div key={role} className="rounded-2xl border p-4">
            <div className="flex items-center justify-between">
              <p className="font-medium capitalize">{role.replaceAll("_", " ")}</p>
              <Badge variant="info">{permissions[0] === "*" ? "platform" : "tenant scoped"}</Badge>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{permissions.join(", ")}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
