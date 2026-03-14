"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);

    try {
      await fetch("/api/auth", {
        method: "DELETE"
      });
    } finally {
      router.replace("/login");
      router.refresh();
      setSubmitting(false);
    }
  }

  return (
    <Button disabled={submitting} onClick={handleLogout} size="sm" type="button" variant="outline">
      <LogOut className="mr-2 h-4 w-4" />
      {submitting ? "Signing out..." : "Logout"}
    </Button>
  );
}
