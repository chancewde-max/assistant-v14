/**
 * Theme Engine
 *
 * Manages UI customization: color themes, accent colors, backgrounds,
 * transparency, font size, and chat bubble styles.
 * Persisted to localStorage so each user keeps their preferences.
 */

// ─── Preset Themes ──────────────────────────────────────────────────

export const THEMES = {
  midnight: {
    name: "Midnight",
    surface950: "#12141d",
    surface900: "#1a1d29",
    surface800: "#2a2e3d",
    surface700: "#3d4255",
    surface300: "#d1d5e0",
    surface200: "#e4e7ef",
    surface100: "#f0f2f7",
  },
  charcoal: {
    name: "Charcoal",
    surface950: "#171717",
    surface900: "#1f1f1f",
    surface800: "#2d2d2d",
    surface700: "#404040",
    surface300: "#d4d4d4",
    surface200: "#e5e5e5",
    surface100: "#f5f5f5",
  },
  ocean: {
    name: "Ocean",
    surface950: "#0c1222",
    surface900: "#111a2e",
    surface800: "#1a2740",
    surface700: "#2a3a55",
    surface300: "#c5d0e0",
    surface200: "#dce4f0",
    surface100: "#eef2f8",
  },
  forest: {
    name: "Forest",
    surface950: "#0d1512",
    surface900: "#141f1a",
    surface800: "#1e2f27",
    surface700: "#2e4238",
    surface300: "#c5d8ce",
    surface200: "#dce8e0",
    surface100: "#eef5f1",
  },
  plum: {
    name: "Plum",
    surface950: "#170f1e",
    surface900: "#1f1528",
    surface800: "#2e2038",
    surface700: "#44334f",
    surface300: "#d5c8de",
    surface200: "#e5dce8",
    surface100: "#f3eff5",
  },
  slate: {
    name: "Slate",
    surface950: "#0f172a",
    surface900: "#1e293b",
    surface800: "#334155",
    surface700: "#475569",
    surface300: "#cbd5e1",
    surface200: "#e2e8f0",
    surface100: "#f1f5f9",
  },
  amoled: {
    name: "AMOLED Black",
    surface950: "#000000",
    surface900: "#0a0a0a",
    surface800: "#171717",
    surface700: "#262626",
    surface300: "#d4d4d4",
    surface200: "#e5e5e5",
    surface100: "#f5f5f5",
  },
  light: {
    name: "Light",
    surface950: "#ffffff",
    surface900: "#f8f9fc",
    surface800: "#e8ebf0",
    surface700: "#d1d5e0",
    surface300: "#64748b",
    surface200: "#475569",
    surface100: "#1e293b",
  },
};

// ─── Accent Colors ──────────────────────────────────────────────────

export const ACCENT_COLORS = {
  indigo: { name: "Indigo", 400: "#818cf8", 500: "#6366f1", 600: "#4f46e5" },
  blue: { name: "Blue", 400: "#60a5fa", 500: "#3b82f6", 600: "#2563eb" },
  cyan: { name: "Cyan", 400: "#22d3ee", 500: "#06b6d4", 600: "#0891b2" },
  emerald: { name: "Emerald", 400: "#34d399", 500: "#10b981", 600: "#059669" },
  amber: { name: "Amber", 400: "#fbbf24", 500: "#f59e0b", 600: "#d97706" },
  orange: { name: "Orange", 400: "#fb923c", 500: "#f97316", 600: "#ea580c" },
  rose: { name: "Rose", 400: "#fb7185", 500: "#f43f5e", 600: "#e11d48" },
  pink: { name: "Pink", 400: "#f472b6", 500: "#ec4899", 600: "#db2777" },
  purple: { name: "Purple", 400: "#c084fc", 500: "#a855f7", 600: "#9333ea" },
  red: { name: "Red", 400: "#f87171", 500: "#ef4444", 600: "#dc2626" },
};

// ─── Background Presets ─────────────────────────────────────────────

export const BACKGROUNDS = [
  { id: "none", name: "None (solid color)", url: null },
  { id: "mountains", name: "Mountains", url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80" },
  { id: "ocean", name: "Ocean", url: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1920&q=80" },
  { id: "forest", name: "Forest", url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920&q=80" },
  { id: "city", name: "City Night", url: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1920&q=80" },
  { id: "stars", name: "Stars", url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1920&q=80" },
  { id: "aurora", name: "Aurora", url: "https://images.unsplash.com/photo-1483347756197-71ef80e95f73?w=1920&q=80" },
  { id: "desert", name: "Desert", url: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1920&q=80" },
  { id: "rain", name: "Rain", url: "https://images.unsplash.com/photo-1515694346937-94d85e39e29b?w=1920&q=80" },
  { id: "space", name: "Space", url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1920&q=80" },
  { id: "abstract", name: "Abstract", url: "https://images.unsplash.com/photo-1550859492-d5da9d8e45f3?w=1920&q=80" },
  { id: "sunset", name: "Sunset", url: "https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=1920&q=80" },
];

// ─── Chat Styles ────────────────────────────────────────────────────

export const CHAT_STYLES = {
  default: { name: "Default", userBg: "bg-transparent", botBg: "bg-[var(--surface-900)]/40" },
  bubbles: { name: "Bubbles", userBg: "bg-[var(--accent-600)]/20 rounded-2xl", botBg: "bg-[var(--surface-800)]/60 rounded-2xl" },
  cards: { name: "Cards", userBg: "bg-[var(--surface-800)]/40 rounded-xl border border-[var(--surface-700)]/30", botBg: "bg-[var(--surface-800)]/60 rounded-xl border border-[var(--surface-700)]/30" },
  minimal: { name: "Minimal", userBg: "bg-transparent border-l-2 border-[var(--accent-500)]/30", botBg: "bg-transparent border-l-2 border-[var(--surface-700)]/30" },
};

// ─── Default Config ─────────────────────────────────────────────────

const DEFAULT_CONFIG = {
  theme: "midnight",
  accent: "indigo",
  background: "none",
  customBgUrl: "",
  bgOpacity: 0.3,     // How much the background shows through (0-1)
  uiOpacity: 0.85,    // UI panel opacity (0.5-1)
  fontSize: "base",   // sm, base, lg
  chatStyle: "default",
  sidebarPosition: "left",
};

const STORAGE_KEY = "claude-assistant-theme";

// ─── Get / Set Config ───────────────────────────────────────────────

export function getThemeConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
  } catch {}
  return { ...DEFAULT_CONFIG };
}

export function saveThemeConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

// ─── Apply Theme to DOM ─────────────────────────────────────────────

export function applyTheme(config) {
  const theme = THEMES[config.theme] || THEMES.midnight;
  const accent = ACCENT_COLORS[config.accent] || ACCENT_COLORS.indigo;

  const root = document.documentElement;

  // Surface colors
  root.style.setProperty("--surface-950", theme.surface950);
  root.style.setProperty("--surface-900", theme.surface900);
  root.style.setProperty("--surface-800", theme.surface800);
  root.style.setProperty("--surface-700", theme.surface700);
  root.style.setProperty("--surface-300", theme.surface300);
  root.style.setProperty("--surface-200", theme.surface200);
  root.style.setProperty("--surface-100", theme.surface100);

  // Accent colors
  root.style.setProperty("--accent-400", accent[400]);
  root.style.setProperty("--accent-500", accent[500]);
  root.style.setProperty("--accent-600", accent[600]);

  // UI opacity
  root.style.setProperty("--ui-opacity", config.uiOpacity);

  // Font size
  const fontSizes = { sm: "13px", base: "14px", lg: "16px" };
  root.style.setProperty("--chat-font-size", fontSizes[config.fontSize] || "14px");

  // Background
  const bg = BACKGROUNDS.find((b) => b.id === config.background);
  const bgUrl = config.customBgUrl || bg?.url || null;

  if (bgUrl) {
    root.style.setProperty("--bg-image", `url(${bgUrl})`);
    root.style.setProperty("--bg-opacity", config.bgOpacity);
  } else {
    root.style.setProperty("--bg-image", "none");
    root.style.setProperty("--bg-opacity", "0");
  }
}
