import { ReportsPageClient } from "@/components/dashboard/reports-page-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getReportsExperience } from "@/lib/supabase/role-experiences";

export default async function ReportsPage({ searchParams }: { searchParams?: { report?: string } }) {
  const session = await requirePageSessionContext();
  const experience = await getReportsExperience(session);

  return (
    <ReportsPageClient
      defaultSectionId={searchParams?.report}
      description={experience.description}
      sections={experience.sections}
      title={experience.title}
    />
  );
}

