import React, { useState, useEffect } from "react";
import {
  MessageSquare, Plus, Settings, Search, FileText, Mail, Calendar, Inbox, LogOut,
  User, Shield, Palette, Trash2, Clock, Contact, ListTodo,
} from "lucide-react";
import { listConversations, deleteConversation } from "../services/api";

export default function Sidebar({ user, usage, conversationId, onClearChat, onLoadChat, onSettings, onAppearance, onAdmin, onLogout }) {
  const [conversations, setConversations] = useState([]);
  const plan = usage?.plan || user?.plan || "trial";
  const planLabels = { trial: "Free Trial", free: "Free", pro: "Pro", unlimited: "Unlimited" };

  useEffect(() => { loadConvos(); }, [conversationId]);

  const loadConvos = async () => {
    try {
      const data = await listConversations();
      setConversations(data.conversations || []);
    } catch {}
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await deleteConversation(id);
    loadConvos();
    if (id === conversationId) onClearChat();
  };

  return (
    <div className="w-64 glass-sidebar flex flex-col h-full shrink-0" style={{ borderRight: "1px solid var(--surface-800)" }}>
      <div className="p-4" style={{ borderBottom: "1px solid var(--surface-800)" }}>
        <h1 className="text-base font-semibold flex items-center gap-2" style={{ color: "var(--surface-100)" }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "var(--accent-500)" }}>
            <MessageSquare size={14} className="text-white" />
          </div>
          <span style={{ fontFamily: "'Georgia', 'Times New Roman', serif", letterSpacing: "0.04em", fontWeight: 700 }}>
            <span style={{ fontSize: "0.65em", textTransform: "uppercase", letterSpacing: "0.15em", opacity: 0.7 }}>THE</span>{" "}
            <span>Assistant</span>
          </span>
        </h1>
      </div>

      <div className="p-3">
        <button onClick={onClearChat} className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors hover:opacity-80" style={{ color: "var(--surface-200)", border: "1px solid var(--surface-700)" }}>
          <Plus size={16} />New Chat
        </button>
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto px-2">
        {conversations.length > 0 && (
          <>
            <p className="text-xs font-medium uppercase tracking-wider mb-1 px-3" style={{ color: "var(--surface-300)" }}>History</p>
            <div className="space-y-0.5">
              {conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onLoadChat(c.id)}
                  className="group flex items-center gap-2 px-3 py-2 text-sm rounded-lg cursor-pointer transition-colors hover:opacity-80"
                  style={{
                    color: "var(--surface-200)",
                    background: c.id === conversationId ? "color-mix(in srgb, var(--accent-500) 15%, transparent)" : "transparent",
                  }}
                >
                  <MessageSquare size={13} style={{ color: "var(--surface-300)", flexShrink: 0 }} />
                  <span className="flex-1 truncate text-xs">{c.title}</span>
                  <button
                    onClick={(e) => handleDelete(e, c.id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: "var(--surface-300)" }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Tools */}
        <p className="text-xs font-medium uppercase tracking-wider mb-1 mt-3 px-3" style={{ color: "var(--surface-300)" }}>Tools</p>
        <div className="space-y-0.5">
          {[
            { icon: Search, label: "Web Search", color: "#60a5fa" },
            { icon: Mail, label: "Email", color: "#34d399" },
            { icon: Calendar, label: "Calendar", color: "#c084fc" },
            { icon: Contact, label: "Contacts", color: "#f472b6" },
            { icon: ListTodo, label: "To-Do List", color: "#fbbf24" },
            { icon: FileText, label: "PDF Reader", color: "#f87171" },
            { icon: Inbox, label: "AI Inbox", color: "#22d3ee" },
            { icon: MessageSquare, label: "SMS", color: "#fb923c" },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex items-center gap-2 px-3 py-1 text-xs rounded-lg" style={{ color: "var(--surface-300)" }}>
              <Icon size={12} style={{ color }} />{label}
            </div>
          ))}
        </div>

        {usage && (
          <div className="mt-3 px-3">
            <div className="rounded-lg p-3" style={{ background: "color-mix(in srgb, var(--surface-800) 50%, transparent)" }}>
              <div className="flex items-center justify-between text-xs mb-2">
                <span style={{ color: "var(--surface-300)" }}>Messages</span>
                <span style={{ color: "var(--surface-200)" }}>{usage.used} / {usage.limit === Infinity ? "∞" : usage.limit}</span>
              </div>
              <div className="w-full h-1.5 rounded-full" style={{ background: "var(--surface-700)" }}>
                <div className="h-1.5 rounded-full transition-all" style={{ background: "var(--accent-500)", width: `${Math.min((usage.used / (usage.limit || 1)) * 100, 100)}%` }} />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-3 space-y-1" style={{ borderTop: "1px solid var(--surface-800)" }}>
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: "color-mix(in srgb, var(--accent-500) 20%, transparent)" }}>
            <User size={12} style={{ color: "var(--accent-400)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs truncate" style={{ color: "var(--surface-200)" }}>{user?.email}</p>
            <span className="text-xs px-1.5 py-0.5 rounded" style={{ color: "var(--accent-400)", background: "color-mix(in srgb, var(--accent-400) 10%, transparent)" }}>
              {planLabels[plan] || plan}
            </span>
          </div>
        </div>
        <button onClick={onAppearance} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors hover:opacity-80" style={{ color: "var(--accent-400)" }}>
          <Palette size={14} />Appearance
        </button>
        <button onClick={onSettings} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors hover:opacity-80" style={{ color: "var(--surface-300)" }}>
          <Settings size={14} />Settings
        </button>
        {(user?.isAdmin || user?.role === "admin") && (
          <button onClick={onAdmin} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors hover:opacity-80" style={{ color: "#f87171" }}>
            <Shield size={14} />Admin
          </button>
        )}
        <button onClick={onLogout} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors hover:opacity-80" style={{ color: "var(--surface-300)" }}>
          <LogOut size={14} />Sign Out
        </button>
      </div>
    </div>
  );
}
