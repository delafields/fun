"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#6366F1", "#E8636A", "#FFB3BA", "#FBBF24"];
const HEART =
  "M50 86C18 62 8 46 8 31 8 17 18 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 12 0 22 9 22 23 0 15-10 31-42 55Z";

function makeHearts() {
  return Array.from({ length: 26 }, (_, i) => {
    const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const distance = 110 + Math.random() * 130;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      size: 12 + Math.random() * 18,
      rotate: Math.random() * 80 - 40,
      color: COLORS[i % COLORS.length],
      delay: Math.random() * 0.12,
    };
  });
}

/** A short burst of hearts after a pick. It closes by itself, or on a tap. */
export function Celebration({ text, onDone }: { text: string; onDone: () => void }) {
  const [hearts] = useState(makeHearts);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(onDone, 2400);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onDone}
      role="status"
      className="fixed inset-0 z-50 bg-cream flex items-center justify-center px-8 overflow-hidden"
    >
      {!reduceMotion &&
        hearts.map((h, i) => (
          <motion.svg
            key={i}
            viewBox="0 0 100 100"
            width={h.size}
            height={h.size}
            aria-hidden
            className="absolute"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: h.x, y: [0, h.y, h.y + 60], scale: [0, 1, 0.9], opacity: [1, 1, 0], rotate: h.rotate }}
            transition={{ duration: 1.8, delay: h.delay, ease: "easeOut" }}
          >
            <path d={HEART} fill={h.color} />
          </motion.svg>
        ))}
      <motion.div
        initial={{ scale: reduceMotion ? 1 : 0.7 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", damping: 12, stiffness: 220 }}
        className="relative text-center"
      >
        <p className="text-slate-500 font-medium mb-1">It&apos;s decided!</p>
        <p
          className="text-3xl font-bold text-slate-900 break-words"
          style={{ fontFamily: "var(--font-outfit)" }}
        >
          {text}
        </p>
      </motion.div>
    </motion.div>
  );
}
