/**
 * API Service with JWT auth
 */

function getToken() {
  try { return localStorage.getItem("auth_token"); } catch { return null; }
}

function setToken(token) {
  try { localStorage.setItem("auth_token", token); } catch {}
}

function clearToken() {
  try { localStorage.removeItem("auth_token"); } catch {}
}

function authHeaders() {
  const token = getToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

// ─── Auth ────────────────────────────────────────────────────────────

export async function sendMagicLink(email) {
  try {
    const res = await fetch("/api/auth?action=send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { error: `Server error (${res.status}): ${text.slice(0, 200)}` };
    }
  } catch (err) {
    return { error: `Network error: ${err.message}` };
  }
}

export async function verifyMagicLink(token) {
  try {
    const res = await fetch("/api/auth?action=verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    const text = await res.text();
    try {
      const data = JSON.parse(text);
      if (data.token) setToken(data.token);
      return data;
    } catch {
      return { error: `Server error (${res.status}): ${text.slice(0, 200)}` };
    }
  } catch (err) {
    return { error: `Network error: ${err.message}` };
  }
}

export async function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  try {
    const res = await fetch("/api/auth?action=me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) { clearToken(); return null; }

    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      clearToken();
      return null;
    }
  } catch {
    return null;
  }
}

export function logout() {
  clearToken();
}

export function isLoggedIn() {
  return !!getToken();
}

// ─── Chat ────────────────────────────────────────────────────────────

export async function sendMessage(messages) {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ messages: messages.map((m) => ({ role: m.role, content: m.content })) }),
    });

    if (res.status === 401) { clearToken(); throw new Error("Session expired. Please sign in again."); }

    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { throw new Error(`Server error (${res.status}): ${text.slice(0, 200)}`); }

    if (res.status === 429) throw new Error(data.error || "Usage limit reached.");
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`);

    return { text: data.response, toolsUsed: data.tools_used || [], usage: data.usage };
  } catch (err) {
    throw err;
  }
}

export async function uploadPDF(file) {
  const formData = new FormData();
  formData.append("file", file);

  const token = getToken();
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch("/api/upload", { method: "POST", headers, body: formData });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || "Upload failed"); }
  return res.json();
}

// ─── Conversations ───────────────────────────────────────────────────

export async function listConversations() {
  const res = await fetch("/api/conversations", { headers: authHeaders() });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { conversations: [] }; }
}

export async function loadConversation(id) {
  const res = await fetch(`/api/conversations?id=${id}`, { headers: authHeaders() });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return null; }
}

export async function saveConversation(id, title, messages) {
  const res = await fetch("/api/conversations", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ id, title, messages }),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { error: text }; }
}

export async function deleteConversation(id) {
  const res = await fetch(`/api/conversations?id=${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { error: text }; }
}

export async function getSettings() {
  const res = await fetch("/api/settings", { headers: authHeaders() });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`Settings error: ${text.slice(0, 200)}`); }
}

export async function updateSettings(section, data) {
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ section, data }),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`Settings error: ${text.slice(0, 200)}`); }
}
