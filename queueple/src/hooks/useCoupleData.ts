"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { CoupleData } from "@/lib/types";
import { POLL_INTERVAL } from "@/lib/constants";

export function useCoupleData(coupleCode: string | undefined) {
  const [data, setData] = useState<CoupleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const versionRef = useRef<number>(0);
  const goneRef = useRef(false);

  const fetchData = useCallback(async () => {
    if (!coupleCode) return;

    try {
      const res = await fetch(`/api/couple?code=${coupleCode}`);
      if (!res.ok) {
        if (res.status === 404) {
          goneRef.current = true;
          setError("Couple not found");
          return;
        }
        throw new Error("Failed to fetch");
      }

      const newData: CoupleData = await res.json();

      if (newData.version !== versionRef.current) {
        versionRef.current = newData.version;
        setData(newData);
      }
      setError(null);
    } catch {
      setError("Connection issue. Retrying...");
    } finally {
      setLoading(false);
    }
  }, [coupleCode]);

  useEffect(() => {
    goneRef.current = false;
    fetchData();

    // Do not poll in the background, or for a couple that does not exist
    const poll = () => {
      if (!goneRef.current && !document.hidden) fetchData();
    };
    const interval = setInterval(poll, POLL_INTERVAL);

    const onFocus = poll;
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
