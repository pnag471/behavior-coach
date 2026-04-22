const BASE = "http://localhost:5000/api";

export async function sendMessage(sessionId, message) {
  const res = await fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });
  if (!res.ok) throw new Error("Chat request failed");
  return res.json(); // { session_id, reply, intent }
}

export async function fetchInsights(sessionId) {
  const res = await fetch(`${BASE}/insights/${sessionId}`);
  if (!res.ok) throw new Error("Insights request failed");
  return res.json();
}

export async function fetchMessages(sessionId) {
  const res = await fetch(`${BASE}/sessions/${sessionId}/messages`);
  if (!res.ok) throw new Error("Messages request failed");
  return res.json();
}
