/**
 * /api/sms-webhook
 *
 * Twilio webhook for incoming SMS. When a user texts the AI's Twilio number:
 *  1. Looks up which user owns that phone number
 *  2. Sends their message to Claude with tools
 *  3. Texts back the response
 *
 * Setup in Twilio Console:
 *  Phone Number → Messaging → Webhook URL → https://yourapp.vercel.app/api/sms-webhook
 *  Method: POST
 */

import { Redis } from "@upstash/redis";
import { getUserSettings } from "./_lib/auth.js";

const kv = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

export default async function handler(req, res) {
  // Twilio sends POST with form-encoded data
  if (req.method !== "POST") {
    return res.status(200).send("<Response></Response>");
  }

  try {
    const from = req.body.From;   // e.g. "+15551234567"
    const body = req.body.Body;   // The text message

    if (!from || !body) {
      return res.status(200).send(twiml("No message received."));
    }

    // Normalize phone — strip +1 prefix to match user settings
    const normalizedPhone = from.replace(/^\+1/, "").replace(/\D/g, "");

    // Look up which user owns this phone number
    const userEmail = await findUserByPhone(normalizedPhone);
    if (!userEmail) {
      return res.status(200).send(twiml("Sorry, your phone number isn't registered. Sign up at the web app and add your number in Settings."));
    }

    // Load conversation context from Redis (last 5 exchanges)
    const ctxKey = `sms:context:${normalizedPhone}`;
    const context = (await kv.get(ctxKey)) || [];

    // Build messages for Claude
    const messages = [];
    for (const ctx of context.slice(-4)) {
      messages.push({ role: "user", content: ctx.user });
      messages.push({ role: "assistant", content: ctx.assistant });
    }
    messages.push({ role: "user", content: body });

    // Call Claude
    const response = await askClaude(messages, userEmail);

    // Save context
    context.push({ user: body, assistant: response });
    if (context.length > 5) context.shift();
    await kv.set(ctxKey, context, { ex: 86400 }); // Expire after 24 hours

    // Reply via TwiML
    return res.status(200).send(twiml(response));
  } catch (err) {
    console.error("SMS webhook error:", err);
    return res.status(200).send(twiml("Sorry, I hit an error. Please try again."));
  }
}

// ─── Find User by Phone Number ───────────────────────────────────────

async function findUserByPhone(phone) {
  // Check the phone lookup index
  const email = await kv.get(`phone:${phone}`);
  if (email) return email;

  // Fallback: scan all users (slower, builds index for next time)
  const allUsers = (await kv.get("stats:users")) || [];
  for (const userEmail of allUsers) {
    const settings = await getUserSettings(userEmail);
    const userPhone = settings.sms?.phone?.replace(/\D/g, "");
    if (userPhone === phone) {
      // Cache for next time
      await kv.set(`phone:${phone}`, userEmail, { ex: 604800 }); // 7 day cache
      return userEmail;
    }
  }
  return null;
}

// ─── Claude API for SMS ──────────────────────────────────────────────

async function askClaude(messages, userEmail) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return "AI not configured.";

  const system = `You are a personal AI assistant responding via SMS.
Keep responses SHORT — under 300 characters when possible.
Use plain text only, no markdown.
You have tools: web_search, send_email, create_calendar_event.
Be direct and helpful.`;

  const tools = [
    {
      name: "web_search",
      description: "Search the web.",
      input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
    },
  ];

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001", // Use Haiku for SMS — fast and cheap
        max_tokens: 512,
        system,
        tools,
        messages,
      }),
    });

    if (!res.ok) return "Sorry, I couldn't process that. Try again.";
    const data = await res.json();

    // Handle tool use (one round max for SMS speed)
    if (data.stop_reason === "tool_use") {
      const toolBlock = data.content.find((b) => b.type === "tool_use");
      if (toolBlock?.name === "web_search") {
        const searchResult = await quickSearch(toolBlock.input.query);
        const followUp = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({
            model: "claude-haiku-4-5-20251001",
            max_tokens: 512,
            system,
            messages: [
              ...messages,
              { role: "assistant", content: data.content },
              { role: "user", content: [{ type: "tool_result", tool_use_id: toolBlock.id, content: searchResult }] },
            ],
          }),
        });
        if (followUp.ok) {
          const followData = await followUp.json();
          return extractText(followData);
        }
      }
    }

    return extractText(data);
  } catch (err) {
    console.error("Claude SMS error:", err);
    return "Sorry, something went wrong.";
  }
}

async function quickSearch(query) {
  const apiKey = process.env.BRAVE_API_KEY;
  if (!apiKey) return JSON.stringify({ error: "Search unavailable" });
  try {
    const params = new URLSearchParams({ q: query, count: "3" });
    const res = await fetch(`https://api.search.brave.com/res/v1/web/search?${params}`, {
      headers: { Accept: "application/json", "X-Subscription-Token": apiKey },
    });
    if (!res.ok) return JSON.stringify({ error: "Search failed" });
    const data = await res.json();
    return JSON.stringify({
      results: (data.web?.results || []).slice(0, 3).map((r) => ({ title: r.title, snippet: r.description?.slice(0, 150) })),
    });
  } catch { return JSON.stringify({ error: "Search failed" }); }
}

function extractText(data) {
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  // Twilio SMS limit is 1600 chars
  return text.slice(0, 1500) || "Done!";
}

function twiml(message) {
  // TwiML response format
  const escaped = message.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escaped}</Message></Response>`;
}
