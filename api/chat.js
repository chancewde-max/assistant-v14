/**
 * /api/chat — Multi-tenant Claude chat with per-user tool configs
 *
 * Each user's SMTP, IMAP, Calendar, and SMS settings are loaded
 * from Vercel KV so every user has their own integrations.
 *
 * Global env vars still needed:
 *   ANTHROPIC_API_KEY — shared (you pay for API usage)
 *   BRAVE_API_KEY     — shared (search)
 *   JWT_SECRET        — for auth
 */

import nodemailer from "nodemailer";
import { google } from "googleapis";
import { Redis } from "@upstash/redis";
import {
  authenticateRequest,
  getUserSettings,
  trackUsage,
  checkUsageLimit,
} from "./_lib/auth.js";

const kv = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";

const SYSTEM_PROMPT = `You are a powerful personal AI assistant. Each user has their own integrations configured.

Tools available:
1. **Web Search** — Brave Search for current information
2. **Send Email** — Send via the user's SMTP. ALWAYS confirm details before sending.
3. **Google Calendar** — Create events on the user's calendar.
4. **Check Inbox** — Read emails from the user's AI inbox.
5. **Send SMS** — Text the user via carrier gateway.
6. **Contacts** — Save, search, and manage contacts. When the user says "email John", look up John's email first.
7. **To-Do List** — Add, complete, and list tasks with optional due dates and priorities.
8. **Notes** — Save notes for later reference.

Guidelines:
- For emails: ALWAYS confirm recipient, subject, and body before sending. Look up contacts by name if the user doesn't provide an email address.
- For calendar: Confirm event details before creating.
- Keep SMS responses very short (under 155 chars).
- When a PDF is uploaded, its content is provided. Answer questions, summarize, or review it.
- If a tool isn't configured, tell the user to set it up in Settings.
- When the user asks about their tasks, always use the list_todos tool to show current items.
- When the user mentions a person by name, check contacts first to find their info.
- Be concise and helpful. Use markdown formatting.`;

const TOOLS = [
  {
    name: "web_search",
    description: "Search the web using Brave Search.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query" },
        count: { type: "number", description: "Results count (1-10, default 5)" },
      },
      required: ["query"],
    },
  },
  {
    name: "send_email",
    description: "Send an email via the user's SMTP config. Confirm with user first.",
    input_schema: {
      type: "object",
      properties: {
        to: { type: "string" },
        subject: { type: "string" },
        body: { type: "string" },
        cc: { type: "string", description: "Optional CC addresses" },
      },
      required: ["to", "subject", "body"],
    },
  },
  {
    name: "create_calendar_event",
    description: "Create a Google Calendar event. Confirm details first.",
    input_schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        description: { type: "string" },
        start_datetime: { type: "string", description: "ISO 8601 with timezone" },
        end_datetime: { type: "string", description: "ISO 8601 (default: +1hr)" },
        location: { type: "string" },
      },
      required: ["summary", "start_datetime"],
    },
  },
  {
    name: "check_inbox",
    description: "Check the user's AI email inbox for new messages.",
    input_schema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "send_sms",
    description: "Send an SMS text message to the user's phone via Twilio. Can send longer messages than carrier gateways.",
    input_schema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The text message to send" },
      },
      required: ["message"],
    },
  },
  {
    name: "save_note",
    description: "Save a note.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        content: { type: "string" },
      },
      required: ["title", "content"],
    },
  },
  {
    name: "save_contact",
    description: "Save a new contact or update an existing one. Use when the user tells you someone's info.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full name" },
        email: { type: "string", description: "Email address" },
        phone: { type: "string", description: "Phone number" },
        company: { type: "string", description: "Company or organization" },
        notes: { type: "string", description: "Any notes about this contact" },
      },
      required: ["name"],
    },
  },
  {
    name: "search_contacts",
    description: "Search contacts by name, email, or company. Use before sending emails to look up addresses.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Name, email, or company to search for" },
      },
      required: ["query"],
    },
  },
  {
    name: "add_todo",
    description: "Add a task to the user's to-do list.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Task description" },
        due_date: { type: "string", description: "Due date (ISO 8601 or natural like 'Friday')" },
        priority: { type: "string", enum: ["low", "medium", "high"], description: "Priority level" },
      },
      required: ["text"],
    },
  },
  {
    name: "list_todos",
    description: "List the user's current to-do items. Can filter by status.",
    input_schema: {
      type: "object",
      properties: {
        show_completed: { type: "boolean", description: "Include completed items (default false)" },
      },
    },
  },
  {
    name: "complete_todo",
    description: "Mark a to-do item as done by its ID or by matching text.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Todo ID" },
        match_text: { type: "string", description: "Text to match if ID not known" },
      },
    },
  },
];

// ─── Tool Implementations (per-user settings) ───────────────────────

async function webSearch(query, count = 5) {
  const apiKey = process.env.BRAVE_API_KEY;
  if (!apiKey) return JSON.stringify({ error: "Web search not available. Admin has not configured BRAVE_API_KEY." });

  try {
    const params = new URLSearchParams({ q: query, count: Math.min(count, 10).toString() });
    const res = await fetch(`https://api.search.brave.com/res/v1/web/search?${params}`, {
      headers: { Accept: "application/json", "X-Subscription-Token": apiKey },
    });
    if (!res.ok) return JSON.stringify({ error: `Search error: ${res.status}` });
    const data = await res.json();
    return JSON.stringify({
      results: (data.web?.results || []).map((r) => ({ title: r.title, url: r.url, snippet: r.description })),
    });
  } catch (err) {
    return JSON.stringify({ error: err.message });
  }
}

async function sendEmail(settings, to, subject, body, cc) {
  const { smtp } = settings;
  if (!smtp.host || !smtp.user || !smtp.pass) {
    return JSON.stringify({ error: "Email not configured. Go to Settings → Email to set up SMTP." });
  }
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port || 587,
      secure: (smtp.port || 587) === 465,
      auth: { user: smtp.user, pass: smtp.pass },
    });
    const opts = { from: smtp.user, to, subject, html: body };
    if (cc) opts.cc = cc;
    const info = await transporter.sendMail(opts);
    return JSON.stringify({ success: true, messageId: info.messageId, to, subject });
  } catch (err) {
    return JSON.stringify({ error: `Email failed: ${err.message}` });
  }
}

async function createCalendarEvent(settings, summary, startDt, endDt, description, location) {
  const { google: gCfg } = settings;
  if (!gCfg.clientId || !gCfg.clientSecret || !gCfg.refreshToken) {
    return JSON.stringify({ error: "Google Calendar not configured. Go to Settings → Calendar." });
  }
  try {
    const oauth2 = new google.auth.OAuth2(gCfg.clientId, gCfg.clientSecret);
    oauth2.setCredentials({ refresh_token: gCfg.refreshToken });
    const cal = google.calendar({ version: "v3", auth: oauth2 });

    if (!endDt) {
      const s = new Date(startDt);
      s.setHours(s.getHours() + 1);
      endDt = s.toISOString();
    }

    const result = await cal.events.insert({
      calendarId: "primary",
      resource: {
        summary, description: description || "", location: location || "",
        start: { dateTime: startDt }, end: { dateTime: endDt },
      },
    });
    return JSON.stringify({ success: true, event: result.data.summary, link: result.data.htmlLink });
  } catch (err) {
    return JSON.stringify({ error: `Calendar error: ${err.message}` });
  }
}

async function checkInbox(settings) {
  const { imap } = settings;
  if (!imap.user || !imap.pass) {
    return JSON.stringify({ error: "AI inbox not configured. Go to Settings → AI Inbox." });
  }
  try {
    const { ImapFlow } = await import("imapflow");
    const client = new ImapFlow({
      host: imap.host || "imap.gmail.com", port: 993, secure: true,
      auth: { user: imap.user, pass: imap.pass }, logger: false,
    });
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const uids = await client.search({ seen: false }, { uid: true });
      if (!uids?.length) { return JSON.stringify({ new_emails: 0, emails: [] }); }

      const emails = [];
      for (const uid of uids.slice(-10)) {
        try {
          const msg = await client.fetchOne(uid, { uid: true, envelope: true }, { uid: true });
          if (msg?.envelope) {
            emails.push({
              uid, from: msg.envelope.from?.[0]?.address || "unknown",
              subject: msg.envelope.subject || "(no subject)",
              date: msg.envelope.date ? new Date(msg.envelope.date).toISOString() : null,
            });
          }
        } catch {}
      }
      return JSON.stringify({ new_emails: emails.length, emails });
    } finally { lock.release(); }
  } catch (err) {
    return JSON.stringify({ error: `Inbox error: ${err.message}` });
  }
}

async function sendSMS(settings, message) {
  const { sms } = settings;
  if (!sms.phone) {
    return JSON.stringify({ error: "SMS not configured. Go to Settings → SMS Alerts and add your phone number." });
  }

  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
    return JSON.stringify({ error: "Twilio not configured by admin. SMS unavailable." });
  }

  try {
    const twilio = (await import("twilio")).default;
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

    // Format phone number — ensure it has +1 prefix
    let toPhone = sms.phone.replace(/\D/g, "");
    if (toPhone.length === 10) toPhone = "1" + toPhone;
    if (!toPhone.startsWith("+")) toPhone = "+" + toPhone;

    // Twilio SMS limit is 1600 chars, but keep it reasonable
    const truncated = message.length > 1500 ? message.slice(0, 1500) + "..." : message;

    const msg = await client.messages.create({
      body: truncated,
      from: TWILIO_PHONE_NUMBER,
      to: toPhone,
    });

    return JSON.stringify({ success: true, message: "SMS sent!", sid: msg.sid });
  } catch (err) {
    return JSON.stringify({ error: `SMS failed: ${err.message}` });
  }
}

// ─── Contacts & Todos (stored in Redis per user) ────────────────────

async function saveContact(email, contact) {
  const key = `user:${email}:contacts`;
  let contacts = (await kv.get(key)) || [];

  // Check for existing by name or email
  const existing = contacts.findIndex((c) =>
    c.name?.toLowerCase() === contact.name?.toLowerCase() ||
    (contact.email && c.email?.toLowerCase() === contact.email?.toLowerCase())
  );

  if (existing >= 0) {
    contacts[existing] = { ...contacts[existing], ...contact, updatedAt: new Date().toISOString() };
  } else {
    contacts.unshift({
      id: `cont_${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...contact,
    });
  }

  if (contacts.length > 500) contacts = contacts.slice(0, 500);
  await kv.set(key, contacts);
  return JSON.stringify({ success: true, action: existing >= 0 ? "updated" : "created", contact: contact.name });
}

async function searchContacts(email, query) {
  const contacts = (await kv.get(`user:${email}:contacts`)) || [];
  const q = query.toLowerCase();
  const matches = contacts.filter((c) =>
    c.name?.toLowerCase().includes(q) ||
    c.email?.toLowerCase().includes(q) ||
    c.company?.toLowerCase().includes(q)
  );
  return JSON.stringify({ results: matches.slice(0, 10), total: matches.length });
}

async function addTodo(email, text, dueDate, priority) {
  const key = `user:${email}:todos`;
  let todos = (await kv.get(key)) || [];

  const todo = {
    id: `todo_${Date.now()}`,
    text,
    done: false,
    dueDate: dueDate || null,
    priority: priority || "medium",
    createdAt: new Date().toISOString(),
  };

  todos.unshift(todo);
  if (todos.length > 200) todos = todos.slice(0, 200);
  await kv.set(key, todos);
  return JSON.stringify({ success: true, todo });
}

async function listTodos(email, showCompleted = false) {
  const todos = (await kv.get(`user:${email}:todos`)) || [];
  const filtered = showCompleted ? todos : todos.filter((t) => !t.done);
  return JSON.stringify({
    todos: filtered,
    total: todos.length,
    pending: todos.filter((t) => !t.done).length,
    completed: todos.filter((t) => t.done).length,
  });
}

async function completeTodo(email, id, matchText) {
  const key = `user:${email}:todos`;
  let todos = (await kv.get(key)) || [];

  let idx = -1;
  if (id) {
    idx = todos.findIndex((t) => t.id === id);
  } else if (matchText) {
    const q = matchText.toLowerCase();
    idx = todos.findIndex((t) => t.text.toLowerCase().includes(q));
  }

  if (idx < 0) return JSON.stringify({ error: "Todo not found" });

  todos[idx].done = true;
  todos[idx].completedAt = new Date().toISOString();
  await kv.set(key, todos);
  return JSON.stringify({ success: true, completed: todos[idx].text });
}

// ─── Tool Router ─────────────────────────────────────────────────────

async function executeTool(name, input, userSettings, userEmail) {
  switch (name) {
    case "web_search": return await webSearch(input.query, input.count);
    case "send_email": return await sendEmail(userSettings, input.to, input.subject, input.body, input.cc);
    case "create_calendar_event": return await createCalendarEvent(userSettings, input.summary, input.start_datetime, input.end_datetime, input.description, input.location);
    case "check_inbox": return await checkInbox(userSettings);
    case "send_sms": return await sendSMS(userSettings, input.message);
    case "save_note": return JSON.stringify({ success: true, note: { title: input.title, saved_at: new Date().toISOString() } });
    case "save_contact": return await saveContact(userEmail, input);
    case "search_contacts": return await searchContacts(userEmail, input.query);
    case "add_todo": return await addTodo(userEmail, input.text, input.due_date, input.priority);
    case "list_todos": return await listTodos(userEmail, input.show_completed);
    case "complete_todo": return await completeTodo(userEmail, input.id, input.match_text);
    default: return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}

// ─── Claude API ──────────────────────────────────────────────────────

async function callClaude(apiKey, messages) {
  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4096, system: SYSTEM_PROMPT, tools: TOOLS, messages }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

// ─── Main Handler ────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  // Authenticate user
  const email = await authenticateRequest(req);
  if (!email) return res.status(401).json({ error: "Not authenticated. Please sign in." });

  // Check usage limits
  const usageCheck = await checkUsageLimit(email);
  if (!usageCheck.allowed) {
    return res.status(429).json({ error: usageCheck.reason, usage: usageCheck });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });

  try {
    const { messages } = req.body;
    if (!messages?.length) return res.status(400).json({ error: "messages required" });

    // Load this user's integration settings
    const userSettings = await getUserSettings(email);

    let fullMessages = [...messages];
    let response = await callClaude(apiKey, fullMessages);
    const toolsUsed = [];

    let iterations = 0;
    while (response.stop_reason === "tool_use" && iterations < 10) {
      iterations++;
      fullMessages.push({ role: "assistant", content: response.content });

      const toolResults = [];
      for (const block of response.content) {
        if (block.type === "tool_use") {
          toolsUsed.push({ name: block.name, input: block.input });
          const result = await executeTool(block.name, block.input, userSettings, email);
          toolResults.push({ type: "tool_result", tool_use_id: block.id, content: result });
        }
      }

      fullMessages.push({ role: "user", content: toolResults });
      response = await callClaude(apiKey, fullMessages);
    }

    // Track usage
    await trackUsage(email, toolsUsed);

    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");

    return res.status(200).json({
      response: text,
      tools_used: toolsUsed,
      usage: response.usage,
    });
  } catch (err) {
    console.error("Chat error:", err);
    return res.status(500).json({ error: err.message });
  }
}
