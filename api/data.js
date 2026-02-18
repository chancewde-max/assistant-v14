/**
 * /api/data
 *
 * Per-user data storage for contacts and todos.
 *
 *   GET/POST/DELETE /api/data?type=contacts
 *   GET/POST/DELETE /api/data?type=todos
 *
 * Storage:
 *   user:{email}:contacts → [{id, name, email, phone, company, notes}]
 *   user:{email}:todos    → [{id, text, done, dueDate, priority, createdAt}]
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

  const type = req.query.type;
  if (!type || !["contacts", "todos"].includes(type)) {
    return res.status(400).json({ error: "type required: contacts or todos" });
  }

  const key = `user:${email}:${type}`;

  try {
    // ── List all ──
    if (req.method === "GET") {
      const items = (await kv.get(key)) || [];
      return res.status(200).json({ [type]: items });
    }

    // ── Add or update ──
    if (req.method === "POST") {
      const { item, action } = req.body;
      let items = (await kv.get(key)) || [];

      if (action === "update" && item?.id) {
        const idx = items.findIndex((i) => i.id === item.id);
        if (idx >= 0) items[idx] = { ...items[idx], ...item };
        else return res.status(404).json({ error: "Item not found" });
      } else {
        // Add new
        const newItem = {
          id: `${type.slice(0, 4)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          ...item,
        };
        items.unshift(newItem);
      }

      // Limit: 500 contacts, 200 todos
      const limit = type === "contacts" ? 500 : 200;
      if (items.length > limit) items = items.slice(0, limit);

      await kv.set(key, items);
      return res.status(200).json({ success: true, count: items.length });
    }

    // ── Delete ──
    if (req.method === "DELETE") {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "id required" });

      let items = (await kv.get(key)) || [];
      items = items.filter((i) => i.id !== id);
      await kv.set(key, items);

      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Data error:", err);
    return res.status(500).json({ error: err.message });
  }
}
