"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CoupleProvider, useCouple } from "@/context/CoupleContext";

function DashboardGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, loaded, loading, data, error, refetch, clearSession } = useCouple();

  useEffect(() => {
    if (loaded && !session) {
      router.replace("/");
    }
  }, [loaded, session, router]);

  if (loaded && session && !loading && !data && error) {
    const gone = error === "Couple not found";
    return (
      <div className="min-h-dvh bg-cream flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2" style={{ fontFamily: "var(--font-outfit)" }}>
          {gone ? "We can't find your couple" : "Can't connect"}
        </h1>
        <p className="text-slate-500 mb-6 max-w-xs">
          {gone
            ? "Your lists are not on the server. Start again, or join with a different code."
            : "Your lists did not load. Check your connection and try again."}
        </p>
        <button
          onClick={gone ? clearSession : refetch}
          className="px-8 py-3 bg-indigo-500 text-white font-semibold rounded-2xl"
        >
          {gone ? "Start over" : "Try again"}
        </button>
      </div>
    );
  }

  if (!loaded || loading || !data) {
    return (
      <div className="min-h-dvh bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-slate-200 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CoupleProvider>
      <DashboardGuard>
        <div className="min-h-dvh bg-cream safe-top">
          {children}
        </div>
      </DashboardGuard>
    </CoupleProvider>
  );
}
