import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAgents } from "@/lib/supabase/queries";
import { currency } from "@/lib/utils";

export default async function AgentsPage() {
  const agents = await getAgents();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Agent Network</CardTitle>
        </CardHeader>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <Card key={agent.id}>
            <CardHeader>
              <CardTitle>{agent.fullName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>{agent.agencyName}</p>
              <p>{agent.email}</p>
              <p>{agent.phone}</p>
              <p>Commission rate: {agent.commissionRate.toFixed(2)}%</p>
              <p className="text-base font-medium text-foreground">Paid commissions: {currency(agent.totalCommission)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

