import React, { useState, useEffect, useRef } from "react";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import AdminPage from "./pages/AdminPage";
import AppearancePage from "./pages/AppearancePage";
import Sidebar from "./components/Sidebar";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import { useChat } from "./hooks/useChat";
import { getCurrentUser, verifyMagicLink, logout, isLoggedIn } from "./services/api";
import { getThemeConfig, applyTheme } from "./services/theme";
import { Bot, Search, FileText, Mail, Calendar, Inbox, MessageSquare, Loader2 } from "lucide-react";

function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-lg">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: "color-mix(in srgb, var(--accent-500) 20%, transparent)" }}>
          <Bot size={32} style={{ color: "var(--accent-400)" }} />
        </div>
        <h2 className="text-2xl font-semibold mb-3" style={{ color: "var(--surface-100)" }}>Welcome!</h2>
        <p className="mb-6" style={{ color: "var(--surface-300)" }}>Your personal AI assistant is ready. Set up your integrations in Settings, then start chatting.</p>
        <div className="grid grid-cols-3 gap-2 text-left">
          {[
            { icon: Search, label: "Search", color: "#60a5fa" },
            { icon: FileText, label: "PDFs", color: "#f87171" },
            { icon: Mail, label: "Email", color: "#34d399" },
            { icon: Calendar, label: "Calendar", color: "#c084fc" },
            { icon: Inbox, label: "AI Inbox", color: "#22d3ee" },
            { icon: MessageSquare, label: "SMS", color: "#fb923c" },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex items-center gap-2 p-2.5 rounded-lg glass-panel" style={{ border: "1px solid var(--surface-800)" }}>
              <Icon size={15} style={{ color }} />
              <span className="text-xs" style={{ color: "var(--surface-200)" }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [authState, setAuthState] = useState("loading");
  const [user, setUser] = useState(null);
  const [usage, setUsage] = useState(null);
  const [page, setPage] = useState("chat");
  const { messages, isLoading, error, conversationId, conversationTitle, send, clearChat, loadChat } = useChat();
  const scrollRef = useRef(null);

  // Apply saved theme on mount
  useEffect(() => {
    const config = getThemeConfig();
    applyTheme(config);
  }, []);

  // Check for magic link token in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      window.history.replaceState({}, "", "/");
      verifyMagicLink(token).then((result) => {
        if (result.success) {
          setUser(result.user);
          setAuthState("app");
          loadUserData();
        } else {
          setAuthState("login");
        }
      });
    } else if (isLoggedIn()) {
      loadUserData();
    } else {
      setAuthState("login");
    }
  }, []);

  const loadUserData = async () => {
    try {
      const data = await getCurrentUser();
      if (data) {
        setUser(data.user);
        setUsage(data.usage);
        setAuthState("app");
      } else {
        setAuthState("login");
      }
    } catch {
      setAuthState("login");
    }
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setUsage(null);
    setAuthState("login");
  };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  // Loading
  if (authState === "loading") {
    return (
      <div className="page-scroll flex items-center justify-center" style={{ background: "var(--surface-950)" }}>
        <Loader2 size={32} className="animate-spin" style={{ color: "var(--accent-400)" }} />
      </div>
    );
  }

  // Login
  if (authState === "login") {
    return <LoginPage onCheckToken={loadUserData} />;
  }

  // Settings
  if (page === "settings") {
    return <SettingsPage onBack={() => setPage("chat")} />;
  }

  // Admin
  if (page === "admin") {
    return <AdminPage onBack={() => setPage("chat")} />;
  }

  // Appearance
  if (page === "appearance") {
    return <AppearancePage onBack={() => setPage("chat")} />;
  }

  // Main chat
  return (
    <div className="flex h-screen relative" style={{ background: "var(--surface-950)" }}>
      {/* Background image layer */}
      <div className="app-bg" />

      {/* Content layer */}
      <div className="flex w-full h-full relative z-10">
        <Sidebar
          user={user}
          usage={usage}
          conversationId={conversationId}
          onClearChat={clearChat}
          onLoadChat={loadChat}
          onSettings={() => setPage("settings")}
          onAppearance={() => setPage("appearance")}
          onAdmin={() => setPage("admin")}
          onLogout={handleLogout}
        />
        <div className="flex-1 flex flex-col min-w-0">
          {messages.length === 0 ? (
            <WelcomeScreen />
          ) : (
            <div ref={scrollRef} className="flex-1 overflow-y-auto">
              <div className="max-w-3xl mx-auto">
                {messages.map((msg, i) => <ChatMessage key={i} message={msg} />)}
                {isLoading && (
                  <div className="flex items-center gap-2 px-4 py-4">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--accent-400)" }} />
                      <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--accent-400)", animationDelay: "0.1s" }} />
                      <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--accent-400)", animationDelay: "0.2s" }} />
                    </div>
                    <span className="text-xs" style={{ color: "var(--surface-300)" }}>Claude is working...</span>
                  </div>
                )}
              </div>
            </div>
          )}
          {error && (
            <div className="mx-4 mb-2 px-4 py-2 rounded-lg text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>{error}</div>
          )}
          <ChatInput onSend={send} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
