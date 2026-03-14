import { DashboardChart } from "@/components/dashboard/dashboard-chart";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { QuickActionCard } from "@/components/dashboard/quick-action-card";
import { RecentActivityTable } from "@/components/dashboard/recent-activity-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getDashboardExperience } from "@/lib/supabase/role-experiences";

export default async function DashboardPage() {
  const session = await requirePageSessionContext();
  const experience = await getDashboardExperience(session);

  return (
    <div className="space-y-6">
      {experience.metrics.length > 0 ? <DashboardStats metrics={experience.metrics} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>{experience.title}</CardTitle>
          <CardDescription>{experience.description}</CardDescription>
        </CardHeader>
      </Card>

      {experience.quickLinks.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {experience.quickLinks.map((link) => (
            <QuickActionCard key={`${link.href}-${link.title}`} description={link.description} eyebrow={link.eyebrow} href={link.href} title={link.title} />
          ))}
        </section>
      ) : null}

      {experience.charts.length > 0 ? (
        <section className="grid gap-6 xl:grid-cols-2">
          {experience.charts.map((chart) => (
            <DashboardChart key={chart.title} description={chart.description} points={chart.points} series={chart.series} title={chart.title} />
          ))}
        </section>
      ) : null}

      {experience.reportLinks.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Available Reports</h2>
            <p className="text-sm text-muted-foreground">Role-specific exports and filtered intelligence views built on the live carrier dataset.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {experience.reportLinks.map((link) => (
              <QuickActionCard key={`${link.href}-${link.title}`} description={link.description} href={link.href} title={link.title} />
            ))}
          </div>
        </section>
      ) : null}

      {experience.tables.length > 0 ? (
        <section className="grid gap-6 xl:grid-cols-2">
          {experience.tables.map((table) => (
            <RecentActivityTable
              key={table.title}
              columns={table.columns}
              description={table.description}
              emptyState={table.emptyState}
              rows={table.rows}
              title={table.title}
            />
          ))}
        </section>
      ) : null}
    </div>
  );
}

