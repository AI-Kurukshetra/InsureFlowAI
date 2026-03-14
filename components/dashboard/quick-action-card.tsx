import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function QuickActionCard({
  href,
  title,
  description,
  eyebrow
}: {
  href: string;
  title: string;
  description: string;
  eyebrow?: string;
}) {
  return (
    <Link href={href}>
      <Card className="h-full transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-sm">
        <CardHeader>
          {eyebrow ? <p className="text-xs font-medium uppercase tracking-[0.18em] text-sky-600">{eyebrow}</p> : null}
          <CardTitle className="flex items-center justify-between gap-3 text-lg">
            {title}
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Open workspace</p>
        </CardContent>
      </Card>
    </Link>
  );
}

