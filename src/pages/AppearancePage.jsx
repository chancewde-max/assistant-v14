import React, { useState, useEffect } from "react";
import {
  ArrowLeft, Palette, Image, Type, MessageCircle, Monitor, Sun, Moon, Upload, X,
} from "lucide-react";
import {
  THEMES, ACCENT_COLORS, BACKGROUNDS, CHAT_STYLES,
  getThemeConfig, saveThemeConfig, applyTheme,
} from "../services/theme";

function Section({ title, children }) {
  return (
    <div className="rounded-xl p-5" style={{ background: "var(--surface-900)", borderColor: "var(--surface-800)", borderWidth: 1 }}>
      <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--surface-100)" }}>{title}</h3>
      {children}
    </div>
  );
}

export default function AppearancePage({ onBack }) {
  const [config, setConfig] = useState(getThemeConfig);

  const update = (key, value) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    saveThemeConfig(next);
    applyTheme(next);
  };

  return (
    <div className="page-scroll p-4" style={{ background: "var(--surface-950)" }}>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={onBack} style={{ color: "var(--surface-300)" }}><ArrowLeft size={20} /></button>
          <Palette size={20} style={{ color: "var(--accent-400)" }} />
          <h1 className="text-xl font-semibold" style={{ color: "var(--surface-100)" }}>Appearance</h1>
        </div>

        <div className="space-y-4">
          {/* Color Theme */}
          <Section title="Color Theme">
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(THEMES).map(([id, theme]) => (
                <button
                  key={id}
                  onClick={() => update("theme", id)}
                  className={`relative rounded-lg p-3 text-left transition-all ${config.theme === id ? "ring-2" : "hover:opacity-80"}`}
                  style={{
                    background: theme.surface900,
                    borderColor: theme.surface800,
                    borderWidth: 1,
                    ringColor: config.theme === id ? "var(--accent-500)" : "transparent",
                    boxShadow: config.theme === id ? `0 0 0 2px var(--accent-500)` : "none",
                  }}
                >
                  <div className="flex gap-1 mb-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: theme.surface950 }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: theme.surface800 }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: theme.surface700 }} />
                  </div>
                  <span className="text-xs font-medium" style={{ color: theme.surface100 }}>{theme.name}</span>
                </button>
              ))}
            </div>
          </Section>

          {/* Accent Color */}
          <Section title="Accent Color">
            <div className="flex flex-wrap gap-2">
              {Object.entries(ACCENT_COLORS).map(([id, color]) => (
                <button
                  key={id}
                  onClick={() => update("accent", id)}
                  className="w-10 h-10 rounded-full transition-all flex items-center justify-center"
                  style={{
                    background: color[500],
                    boxShadow: config.accent === id ? `0 0 0 3px var(--surface-950), 0 0 0 5px ${color[500]}` : "none",
                  }}
                  title={color.name}
                >
                  {config.accent === id && (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8.5L6.5 12L13 4" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  )}
                </button>
              ))}
            </div>
          </Section>

          {/* Background */}
          <Section title="Background Image">
            <div className="grid grid-cols-4 gap-2 mb-4">
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => update("background", bg.id)}
                  className="relative rounded-lg overflow-hidden h-16 transition-all"
                  style={{
                    boxShadow: config.background === bg.id ? `0 0 0 2px var(--accent-500)` : "none",
                  }}
                >
                  {bg.url ? (
                    <img src={bg.url} alt={bg.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs" style={{ background: "var(--surface-800)", color: "var(--surface-300)" }}>
                      None
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 text-white text-xs font-medium" style={{ background: "rgba(0,0,0,0.6)", fontSize: "10px" }}>
                    {bg.name}
                  </div>
                </button>
              ))}
            </div>

            {/* Custom URL */}
            <div className="flex gap-2 items-center">
              <Image size={14} style={{ color: "var(--surface-300)" }} />
              <input
                type="text"
                value={config.customBgUrl}
                onChange={(e) => update("customBgUrl", e.target.value)}
                placeholder="Custom image URL (paste any image link)"
                className="flex-1 rounded-lg px-3 py-2 text-xs outline-none"
                style={{ background: "var(--surface-800)", border: "1px solid var(--surface-700)", color: "var(--surface-100)" }}
              />
              {config.customBgUrl && (
                <button onClick={() => update("customBgUrl", "")} style={{ color: "var(--surface-300)" }}><X size={14} /></button>
              )}
            </div>

            {/* Background opacity */}
            {(config.background !== "none" || config.customBgUrl) && (
              <div className="mt-3">
                <div className="flex justify-between mb-1">
                  <span className="text-xs" style={{ color: "var(--surface-300)" }}>Background visibility</span>
                  <span className="text-xs" style={{ color: "var(--surface-200)" }}>{Math.round(config.bgOpacity * 100)}%</span>
                </div>
                <input
                  type="range" min="0.1" max="0.8" step="0.05"
                  value={config.bgOpacity}
                  onChange={(e) => update("bgOpacity", parseFloat(e.target.value))}
                  className="w-full accent-[var(--accent-500)]"
                />
              </div>
            )}
          </Section>

          {/* UI Opacity */}
          <Section title="UI Transparency">
            <div className="flex justify-between mb-1">
              <span className="text-xs" style={{ color: "var(--surface-300)" }}>Panel opacity</span>
              <span className="text-xs" style={{ color: "var(--surface-200)" }}>{Math.round(config.uiOpacity * 100)}%</span>
            </div>
            <input
              type="range" min="0.5" max="1" step="0.05"
              value={config.uiOpacity}
              onChange={(e) => update("uiOpacity", parseFloat(e.target.value))}
              className="w-full accent-[var(--accent-500)]"
            />
            <p className="text-xs mt-1" style={{ color: "var(--surface-300)", opacity: 0.6 }}>
              Lower values let the background show through panels
            </p>
          </Section>

          {/* Chat Style */}
          <Section title="Chat Style">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(CHAT_STYLES).map(([id, style]) => (
                <button
                  key={id}
                  onClick={() => update("chatStyle", id)}
                  className="rounded-lg p-3 text-left transition-all"
                  style={{
                    background: "var(--surface-800)",
                    border: config.chatStyle === id ? "2px solid var(--accent-500)" : "1px solid var(--surface-700)",
                  }}
                >
                  <span className="text-xs font-medium block mb-2" style={{ color: "var(--surface-100)" }}>{style.name}</span>
                  <div className="space-y-1">
                    <div className="h-2 rounded" style={{ background: "var(--accent-500)", opacity: 0.3, width: "70%" }} />
                    <div className="h-2 rounded" style={{ background: "var(--surface-700)", width: "85%" }} />
                  </div>
                </button>
              ))}
            </div>
          </Section>

          {/* Font Size */}
          <Section title="Font Size">
            <div className="flex gap-2">
              {[
                { id: "sm", label: "Small" },
                { id: "base", label: "Default" },
                { id: "lg", label: "Large" },
              ].map((size) => (
                <button
                  key={size.id}
                  onClick={() => update("fontSize", size.id)}
                  className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{
                    background: config.fontSize === size.id ? "var(--accent-600)" : "var(--surface-800)",
                    color: config.fontSize === size.id ? "white" : "var(--surface-200)",
                    border: `1px solid ${config.fontSize === size.id ? "var(--accent-500)" : "var(--surface-700)"}`,
                  }}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </Section>

          {/* Reset */}
          <button
            onClick={() => {
              const defaults = {
                theme: "midnight", accent: "indigo", background: "none",
                customBgUrl: "", bgOpacity: 0.3, uiOpacity: 0.85,
                fontSize: "base", chatStyle: "default", sidebarPosition: "left",
              };
              setConfig(defaults);
              saveThemeConfig(defaults);
              applyTheme(defaults);
            }}
            className="w-full py-2.5 rounded-lg text-sm transition-colors"
            style={{ background: "var(--surface-900)", border: "1px solid var(--surface-800)", color: "var(--surface-300)" }}
          >
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
}
