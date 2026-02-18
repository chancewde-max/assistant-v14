/**
 * /api/conversations
 *
 * Persistent conversation history stored in Upstash Redis.
 *
 *   GET    /api/conversations              → List all conversations
 *   GET    /api/conversations?id=xxx       → Load one conversation
 *   POST   /api/conversations              → Save/update conversation
 *   DELETE /api/conversations?id=xxx       → Delete conversation
 *
 * Storage:
 *   user:{email}:convos         → [{id, title, updatedAt, messageCount}] (index)
 *   user:{email}:convo:{id}     → {id, title, messages, createdAt, updatedAt}
 */

import { Redis } from "@upstash/redis";
import { authenticateRequest } from "./_lib/auth.js";

const kv = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();

  const email = await authenticateRequest(req);
  if (!email) return res.status(401).json({ error: "Not authenticated" });

  try {
    // ── List conversations ──
    if (req.method === "GET" && !req.query.id) {
      const index = (await kv.get(`user:${email}:convos`)) || [];
      return res.status(200).json({ conversations: index });
    }

    // ── Load single conversation ──
    if (req.method === "GET" && req.query.id) {
      const convo = await kv.get(`user:${email}:convo:${req.query.id}`);
      if (!convo) return res.status(404).json({ error: "Conversation not found" });
      return res.status(200).json({ conversation: convo });
    }

    // ── Save/update conversation ──
    if (req.method === "POST") {
      const { id, title, messages } = req.body;
      if (!messages?.length) return res.status(400).json({ error: "messages required" });

      const convoId = id || `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const now = new Date().toISOString();

      // Auto-generate title from first user message if not provided
      const autoTitle = title || messages.find((m) => m.role === "user")?.displayContent?.slice(0, 60) || "New Conversation";

      const convo = {
        id: convoId,
        title: autoTitle,
        messages,
        createdAt: id ? undefined : now, // Keep original if updating
        updatedAt: now,
      };

      // Load existing to preserve createdAt
      if (id) {
        const existing = await kv.get(`user:${email}:convo:${id}`);
        if (existing) convo.createdAt = existing.createdAt;
      }
      if (!convo.createdAt) convo.createdAt = now;

      // Save conversation data
      await kv.set(`user:${email}:convo:${convoId}`, convo);

      // Update index
      let index = (await kv.get(`user:${email}:convos`)) || [];
      const existing = index.findIndex((c) => c.id === convoId);
      const indexEntry = {
        id: convoId,
        title: autoTitle,
        updatedAt: now,
        messageCount: messages.length,
        preview: messages.filter((m) => m.role === "user").pop()?.displayContent?.slice(0, 80) || "",
      };

      if (existing >= 0) {
        index[existing] = indexEntry;
      } else {
        index.unshift(indexEntry);
      }

      // Keep max 50 conversations
      if (index.length > 50) {
        const removed = index.splice(50);
        for (const old of removed) {
          await kv.del(`user:${email}:convo:${old.id}`);
        }
      }

      await kv.set(`user:${email}:convos`, index);

      return res.status(200).json({ success: true, id: convoId, title: autoTitle });
    }

    // ── Delete conversation ──
    if (req.method === "DELETE") {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "id required" });

      await kv.del(`user:${email}:convo:${id}`);

      let index = (await kv.get(`user:${email}:convos`)) || [];
      index = index.filter((c) => c.id !== id);
      await kv.set(`user:${email}:convos`, index);

      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Conversations error:", err);
    return res.status(500).json({ error: err.message });
  }
}
