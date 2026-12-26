"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { CoupleData } from "@/lib/types";
import { POLL_INTERVAL, IDLE_LIMIT } from "@/lib/constants";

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

    // Do not poll in the background, for a couple that does not exist, or on a
    // screen that nobody touches. Each poll keeps the free database awake.
    let lastActive = Date.now();
    const isIdle = () => Date.now() - lastActive > IDLE_LIMIT;
    const poll = () => {
      if (!goneRef.current && !document.hidden && !isIdle()) fetchData();
    };
    const onActive = () => {
      const wasIdle = isIdle();
      lastActive = Date.now();
      if (wasIdle) poll();
    };
    const interval = setInterval(poll, POLL_INTERVAL);

    const onFocus = () => {
      lastActive = Date.now();
      poll();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("pointerdown", onActive);
    window.addEventListener("keydown", onActive);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pointerdown", onActive);
      window.removeEventListener("keydown", onActive);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
