import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { requirePageSessionContext } from "@/lib/auth/user";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageSessionContext();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <Sidebar session={session} />
      <main className="space-y-6 p-4 lg:p-8">
        <TopBar session={session} />
        {children}
      </main>
    </div>
  );
}
