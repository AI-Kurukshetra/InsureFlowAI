import Link from "next/link";
import { BarChart3, CreditCard, FileText, LayoutDashboard, Settings, Shield, Users, Wallet } from "lucide-react";
import { getVisibleNavPages } from "@/lib/auth/page-access";
import { cn } from "@/lib/utils";
import { SessionContext } from "@/types/domain";

const navItems = [
  { href: "/dashboard", label: "Account Overview", icon: LayoutDashboard },
  { href: "/policies", label: "Policy Portfolio", icon: Shield },
  { href: "/claims", label: "Claims Management", icon: FileText },
  { href: "/agents", label: "Agent Network", icon: Users },
  { href: "/customers", label: "Policyholders", icon: Users },
  { href: "/billing", label: "Billing Center", icon: CreditCard },
  { href: "/reports", label: "Business Intelligence", icon: BarChart3 },
  { href: "/settings", label: "Security Center", icon: Settings }
];

export function Sidebar({ session }: { session: SessionContext }) {
  const visiblePages = new Set(getVisibleNavPages(session.role));

  return (
    <aside className="flex h-full w-full max-w-72 flex-col rounded-r-[2rem] border-r bg-slate-950 px-5 py-8 text-slate-100">
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
          <Wallet className="h-6 w-6" />
        </div>
        <div>
          <p className="text-lg font-semibold">InsureFlow AI</p>
          <p className="text-xs text-slate-400">Personal Auto Platform</p>
        </div>
      </div>
      <nav className="space-y-2">
        {navItems
          .filter((item) => visiblePages.has(item.href))
          .map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white")}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-sm font-medium">Operational Controls</p>
        <p className="mt-2 text-xs text-slate-400">Role-aware navigation, tenant isolation, and secured service endpoints govern every workflow in the operating carrier workspace.</p>
      </div>
    </aside>
  );
}

