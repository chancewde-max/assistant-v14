import React, { useState, useRef } from "react";
import { Send, Paperclip, X, FileText, Loader2 } from "lucide-react";

export default function ChatInput({ onSend, isLoading }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((!text.trim() && !file) || isLoading) return;
    onSend(text.trim(), file);
    setText("");
    setFile(null);
  };

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (f && f.type === "application/pdf") setFile(f);
    else if (f) alert("Only PDF files are supported");
  };

  return (
    <div className="p-4 glass-panel" style={{ borderTop: "1px solid var(--surface-800)" }}>
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
        {file && (
          <div className="flex items-center gap-2 mb-2 px-3 py-1.5 rounded-lg text-xs w-fit" style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", color: "#f87171" }}>
            <FileText size={12} />
            <span>{file.name}</span>
            <button type="button" onClick={() => setFile(null)}><X size={12} /></button>
          </div>
        )}
        <div className="flex items-end gap-2 rounded-xl px-4 py-3" style={{ background: "var(--surface-800)", border: "1px solid var(--surface-700)" }}>
          <button type="button" onClick={() => fileRef.current?.click()} className="shrink-0 pb-0.5 transition-colors hover:opacity-80" style={{ color: "var(--surface-300)" }}>
            <Paperclip size={18} />
          </button>
          <input ref={fileRef} type="file" accept=".pdf" onChange={handleFile} className="hidden" />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
            placeholder="Message Claude..."
            rows={1}
            className="flex-1 bg-transparent text-sm resize-none outline-none max-h-32"
            style={{ color: "var(--surface-100)" }}
          />
          <button
            type="submit"
            disabled={isLoading || (!text.trim() && !file)}
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30"
            style={{ background: "var(--accent-600)", color: "white" }}
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </form>
    </div>
  );
}
