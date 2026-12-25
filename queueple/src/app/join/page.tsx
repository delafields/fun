"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { EmojiPicker } from "@/components/EmojiPicker";
import { useSession } from "@/hooks/useSession";

interface MemberInfo {
  name: string;
  emoji: string;
}

export default function JoinPage() {
  const router = useRouter();
  const { saveSession } = useSession();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [step, setStep] = useState<"code" | "profile" | "reconnect">("code");
  const [creatorName, setCreatorName] = useState("");
  const [members, setMembers] = useState<{ creator: MemberInfo; partner: MemberInfo | null } | null>(null);
  const [selectedRole, setSelectedRole] = useState<"creator" | "partner" | null>(null);
  const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🦊");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const code = digits.join("");

  // An invite link has the code in it, so go directly to the next step
  useEffect(() => {
    const linkCode = new URLSearchParams(window.location.search).get("code");
    if (linkCode && /^\d{6}$/.test(linkCode)) {
      setDigits(linkCode.split(""));
      verifyCode(linkCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleDigitChange(index: number, value: string) {
    if (value.length > 1) value = value.slice(-1);
    if (value && !/^\d$/.test(value)) return;

    const newDigits = [...digits];
    newDigits[index] = value;
    setDigits(newDigits);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(""));
      inputRefs.current[5]?.focus();
    }
  }

  function handlePinChange(index: number, value: string) {
    if (value.length > 1) value = value.slice(-1);
    if (value && !/^\d$/.test(value)) return;
    const newPin = [...pinDigits];
    newPin[index] = value;
    setPinDigits(newPin);
    if (value && index < 3) pinRefs.current[index + 1]?.focus();
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  }

  async function verifyCode(code: string) {
    if (code.length !== 6) {
      setError("Enter all 6 digits");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/couple?code=${code}`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error || "Something went wrong. Try again!");
        return;
      }

      const data = await res.json();
      setMembers(data.members);
      if (data.members.partner) {
        // Couple is full, so this must be one of them on a new device
        setStep("reconnect");
        return;
      }

      setCreatorName(data.members.creator.name);
      setStep("profile");
    } catch {
      setError("Something went wrong. Try again!");
    } finally {
      setLoading(false);
    }
  }

  async function handleReconnect() {
    if (!selectedRole) {
      setError("Select which member you are");
      return;
    }

    const pin = pinDigits.join("");
    if (pin.length !== 4) {
      setError("Enter the 4-digit PIN");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/couple/reconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, pin, role: selectedRole }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to reconnect");
        return;
      }

      saveSession({ coupleCode: code, role: selectedRole });
      router.push("/dashboard");
    } catch {
      setError("Something went wrong. Try again!");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!name.trim()) {
      setError("What should we call you?");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/couple/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name: name.trim(), emoji }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to join");
        return;
      }

      saveSession({ coupleCode: code, role: "partner" });
      router.push("/dashboard");
    } catch {
      setError("Something went wrong. Try again!");
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    if (step === "profile" || step === "reconnect") {
      setStep("code");
      setError("");
      setSelectedRole(null);
      setPinDigits(["", "", "", ""]);
    } else {
      router.back();
    }
  }

  return (
    <div className="min-h-dvh bg-cream flex flex-col items-center px-6 safe-top safe-bottom">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm mt-16"
      >
        <button
          onClick={handleBack}
          className="text-slate-500 mb-8 text-sm flex items-center gap-1"
        >
          <span>&#8592;</span> Back
        </button>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
          {step === "code" && (
            <>
              <h2
                className="text-2xl font-bold text-slate-900 mb-1"
                style={{ fontFamily: "var(--font-outfit)" }}
              >
                Join your partner
              </h2>
              <p className="text-slate-500 text-sm mb-6">
                Enter the 6-digit code they shared
              </p>

              <div className="flex gap-2 justify-center mb-6">
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { inputRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={i === 0 ? handlePaste : undefined}
                    className="digit-box"
                  />
                ))}
              </div>

              {error && (
                <p className="text-rose-500 text-sm mb-4 text-center">
                  {error}
                </p>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => verifyCode(code)}
                disabled={loading || code.length !== 6}
                className="w-full py-4 bg-indigo-500 text-white font-semibold text-lg rounded-2xl shadow-md hover:bg-indigo-600 disabled:opacity-60 transition-all"
              >
                {loading ? "Checking..." : "Next"}
              </motion.button>

              <button
                onClick={() => verifyCode(code)}
                disabled={loading || code.length !== 6}
                className="w-full mt-4 text-sm text-slate-500 hover:text-indigo-500 transition-colors disabled:opacity-40"
              >
                Reconnecting on a new device?
              </button>
            </>
          )}

          {step === "reconnect" && members && (
            <>
              <h2
                className="text-2xl font-bold text-slate-900 mb-1"
                style={{ fontFamily: "var(--font-outfit)" }}
              >
                Welcome back
              </h2>
              <p className="text-slate-500 text-sm mb-6">
                Which one are you?
              </p>

              <div className="space-y-3 mb-6">
                {(["creator", "partner"] as const).map((role) => {
                  const member = members[role];
                  if (!member) return null;
                  return (
                    <button
                      key={role}
                      onClick={() => { setSelectedRole(role); setError(""); }}
                      className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-colors text-left ${
                        selectedRole === role
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span className="text-3xl">{member.emoji}</span>
                      <span className="font-semibold text-slate-900">{member.name}</span>
                    </button>
                  );
                })}
              </div>

              {selectedRole && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                >
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Enter your couple PIN
                  </label>
                  <div className="flex gap-2 justify-center mb-4">
                    {pinDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { pinRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handlePinChange(i, e.target.value)}
                        onKeyDown={(e) => handlePinKeyDown(i, e)}
                        className="digit-box"
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {error && (
                <p className="text-rose-500 text-sm mb-4 text-center">
                  {error}
                </p>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleReconnect}
                disabled={loading || !selectedRole || pinDigits.join("").length !== 4}
                className="w-full py-4 bg-indigo-500 text-white font-semibold text-lg rounded-2xl shadow-md hover:bg-indigo-600 disabled:opacity-60 transition-all"
              >
                {loading ? "Reconnecting..." : "Reconnect"}
              </motion.button>
            </>
          )}

          {step === "profile" && (
            <>
              <h2
                className="text-2xl font-bold text-slate-900 mb-1"
                style={{ fontFamily: "var(--font-outfit)" }}
              >
                Join {creatorName}?
              </h2>
              <p className="text-slate-500 text-sm mb-6">
                Set up your profile
              </p>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                maxLength={20}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-0 outline-none text-slate-900 transition-colors mb-6"
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              />

              <label className="block text-sm font-medium text-slate-700 mb-3">
                Pick your avatar
              </label>
              <EmojiPicker selected={emoji} onSelect={setEmoji} />

              {error && (
                <p className="text-rose-500 text-sm mt-4 text-center">
                  {error}
                </p>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleJoin}
                disabled={loading}
                className="w-full mt-6 py-4 bg-indigo-500 text-white font-semibold text-lg rounded-2xl shadow-md hover:bg-indigo-600 disabled:opacity-60 transition-all"
              >
                {loading ? "Joining..." : "Join"}
              </motion.button>

              <button
                onClick={() => { setStep("reconnect"); setSelectedRole("creator"); setError(""); }}
                className="w-full mt-4 text-sm text-slate-500 hover:text-indigo-500 transition-colors"
              >
                I&apos;m {creatorName}, on a new device
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
