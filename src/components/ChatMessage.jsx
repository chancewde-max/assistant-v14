import React from "react";
import ReactMarkdown from "react-markdown";
import { User, Bot, FileText, Search, Mail, Calendar, StickyNote, Inbox, MessageSquare, Contact, ListTodo, CheckCircle } from "lucide-react";

const TOOL_ICONS = {
  web_search: { icon: Search, label: "Search", color: "#60a5fa", bg: "rgba(96,165,250,0.15)" },
  send_email: { icon: Mail, label: "Email", color: "#34d399", bg: "rgba(52,211,153,0.15)" },
  create_calendar_event: { icon: Calendar, label: "Calendar", color: "#c084fc", bg: "rgba(192,132,252,0.15)" },
  save_note: { icon: StickyNote, label: "Note", color: "#fbbf24", bg: "rgba(251,191,36,0.15)" },
  check_inbox: { icon: Inbox, label: "Inbox", color: "#22d3ee", bg: "rgba(34,211,238,0.15)" },
  send_sms: { icon: MessageSquare, label: "SMS", color: "#fb923c", bg: "rgba(251,146,60,0.15)" },
  save_contact: { icon: Contact, label: "Contact Saved", color: "#f472b6", bg: "rgba(244,114,182,0.15)" },
  search_contacts: { icon: Contact, label: "Contact Lookup", color: "#f472b6", bg: "rgba(244,114,182,0.15)" },
  add_todo: { icon: ListTodo, label: "Task Added", color: "#fbbf24", bg: "rgba(251,191,36,0.15)" },
  list_todos: { icon: ListTodo, label: "Tasks", color: "#fbbf24", bg: "rgba(251,191,36,0.15)" },
  complete_todo: { icon: CheckCircle, label: "Task Done", color: "#34d399", bg: "rgba(52,211,153,0.15)" },
};

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";
  const displayText = message.displayContent || message.content;

  return (
    <div className="flex gap-3 px-4 py-4 chat-message" style={!isUser ? { background: "color-mix(in srgb, var(--surface-900) 40%, transparent)" } : {}}>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: isUser ? "color-mix(in srgb, var(--accent-500) 20%, transparent)" : "rgba(52,211,153,0.15)" }}>
        {isUser ? <User size={16} style={{ color: "var(--accent-400)" }} /> : <Bot size={16} style={{ color: "#34d399" }} />}
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <div className="text-xs font-medium mb-1" style={{ color: "var(--surface-300)" }}>{isUser ? "You" : "Claude"}</div>
        {isUser && message.file && (
          <div className="inline-flex items-center gap-1.5 px-2 py-1 mb-2 rounded-md text-xs" style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", color: "#f87171" }}>
            <FileText size={12} />{message.file.name}
          </div>
        )}
        {!isUser && message.toolsUsed?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {message.toolsUsed.map((tool, i) => {
              const info = TOOL_ICONS[tool.name || tool];
              if (!info) return null;
              const Icon = info.icon;
              return <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs" style={{ background: info.bg, color: info.color }}><Icon size={11} />{info.label}</span>;
            })}
          </div>
        )}
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--surface-100)" }}>{displayText}</p>
        ) : (
          <div className="prose text-sm" style={{ color: "var(--surface-100)" }}><ReactMarkdown>{displayText}</ReactMarkdown></div>
        )}
      </div>
    </div>
  );
}
