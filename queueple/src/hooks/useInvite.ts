"use client";

import { useState } from "react";

/** Opens the share sheet with a join link, or copies the link where there is none. */
export function useInvite(code: string) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}/join?code=${code}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: "Make a list with me on Queueple", url });
        return;
      } catch (e) {
        // The person closed the share sheet
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return { copied, share };
}
