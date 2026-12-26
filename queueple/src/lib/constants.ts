export const DEFAULT_CATEGORIES = [
  { name: "Restaurants", icon: "🍽️" },
  { name: "Movies", icon: "🎬" },
  { name: "Date Nights", icon: "💕" },
  { name: "Activities", icon: "🎯" },
] as const;

export const EMOJI_OPTIONS = [
  "😊", "😎", "🥰", "😏", "🤓", "😴",
  "🦊", "🐻", "🐼", "🐨", "🦁", "🐸",
  "🌸", "🌊", "🔥", "⭐", "🌙", "🍀",
  "🍕", "🍦", "🧁", "🍷", "☕", "🍜",
] as const;

export const CATEGORY_ICON_OPTIONS = [
  "🍽️", "🎬", "💕", "🎯", "📺", "👩‍🍳", "✈️", "☀️",
  "🎮", "🎵", "📚", "🛍️", "🏋️", "🎨", "🍸", "🎪",
] as const;

export const POLL_INTERVAL = 5000;

export const IDLE_LIMIT = 10 * 60 * 1000; // stop polling after 10 minutes with no touch
