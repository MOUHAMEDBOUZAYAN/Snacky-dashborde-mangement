"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/components/providers/auth-provider";

function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-cream">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-orange border-t-transparent" />
    </div>
  );
}

export default function CuisineLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const isAllowed = Boolean(
    user && (user.role === "CUISINIER" || user.role === "ADMIN"),
  );

  useEffect(() => {
    if (!isLoading && !isAllowed) {
      router.replace("/login");
    }
  }, [isLoading, isAllowed, router]);

  if (isLoading || !isAllowed) {
    return <FullPageSpinner />;
  }

  return (
    <div className="min-h-screen bg-brand-cream">
      <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
