import { useState, useRef, useEffect } from "react";
import { useChat } from "./hooks/useChat";
import { fetchInsights } from "./api";

// ── Design tokens ─────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --ink:        #0f0e0d;
    --paper:      #f5f2ec;
    --cream:      #ede9e0;
    --accent:     #c84b2f;
    --accent2:    #2f7ac8;
    --muted:      #8a8378;
    --border:     #d4cfc5;
    --chat-bg:    #faf8f4;
    --user-bg:    #0f0e0d;
    --user-fg:    #f5f2ec;
    --bot-bg:     #ffffff;
  }

  html, body, #root {
    height: 100%;
    background: var(--paper);
    color: var(--ink);
    font-family: 'DM Sans', sans-serif;
    font-size: 15px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }

  /* ── Layout ── */
  .app { display: flex; flex-direction: column; height: 100vh; }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 28px;
    height: 58px;
    border-bottom: 1px solid var(--border);
    background: var(--paper);
    position: sticky; top: 0; z-index: 10;
    flex-shrink: 0;
  }
  .header-logo {
    font-family: 'DM Serif Display', serif;
    font-size: 1.25rem;
    letter-spacing: -0.01em;
  }
  .header-logo span { color: var(--accent); font-style: italic; }

  .nav { display: flex; gap: 4px; }
  .nav-btn {
    background: none; border: none; cursor: pointer;
    padding: 6px 14px; border-radius: 6px;
    font-family: 'DM Mono', monospace; font-size: 0.72rem;
    letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--muted); transition: all 0.15s;
  }
  .nav-btn:hover  { color: var(--ink); background: var(--cream); }
  .nav-btn.active { color: var(--ink); background: var(--cream); font-weight: 500; }

  .session-pill {
    font-family: 'DM Mono', monospace; font-size: 0.65rem;
    color: var(--muted); letter-spacing: 0.04em;
  }

  /* ── Chat page ── */
  .chat-page { display: flex; flex-direction: column; flex: 1; overflow: hidden; background: var(--chat-bg); }

  .messages {
    flex: 1; overflow-y: auto; padding: 28px 0;
    display: flex; flex-direction: column; gap: 4px;
  }
  .messages::-webkit-scrollbar { width: 4px; }
  .messages::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

  .msg-row {
    display: flex; padding: 4px 28px;
    animation: fadeUp 0.2s ease both;
  }
  .msg-row.user  { justify-content: flex-end; }
  .msg-row.assistant { justify-content: flex-start; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .bubble {
    max-width: 560px; padding: 12px 16px;
    border-radius: 16px; line-height: 1.6; font-size: 0.93rem;
  }
  .msg-row.user .bubble {
    background: var(--user-bg); color: var(--user-fg);
    border-bottom-right-radius: 4px;
  }
  .msg-row.assistant .bubble {
    background: var(--bot-bg); color: var(--ink);
    border: 1px solid var(--border);
    border-bottom-left-radius: 4px;
  }

  .intent-tag {
    display: inline-flex; align-items: center; gap: 5px;
    margin-top: 6px; padding: 3px 8px;
    background: var(--cream); border: 1px solid var(--border);
    border-radius: 20px; font-family: 'DM Mono', monospace;
    font-size: 0.67rem; color: var(--muted); letter-spacing: 0.03em;
  }
  .intent-tag .dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--accent2); flex-shrink: 0;
  }

  .typing {
    display: flex; align-items: center; gap: 4px;
    padding: 12px 16px; background: var(--bot-bg);
    border: 1px solid var(--border); border-radius: 16px;
    border-bottom-left-radius: 4px;
  }
  .typing span {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--muted); animation: bounce 1s infinite;
  }
  .typing span:nth-child(2) { animation-delay: 0.15s; }
  .typing span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes bounce {
    0%, 60%, 100% { transform: translateY(0); }
    30% { transform: translateY(-5px); }
  }

  .composer {
    padding: 16px 28px 20px;
    border-top: 1px solid var(--border);
    background: var(--paper);
    display: flex; gap: 10px; align-items: flex-end;
  }
  .composer textarea {
    flex: 1; resize: none;
    padding: 11px 14px; border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--bot-bg); color: var(--ink);
    font-family: 'DM Sans', sans-serif; font-size: 0.9rem;
    line-height: 1.5; outline: none;
    transition: border-color 0.15s;
    max-height: 140px; overflow-y: auto;
  }
  .composer textarea:focus { border-color: var(--ink); }
  .composer textarea::placeholder { color: var(--muted); }

  .send-btn {
    width: 42px; height: 42px; border-radius: 10px;
    border: none; cursor: pointer; flex-shrink: 0;
    background: var(--ink); color: var(--paper);
    display: flex; align-items: center; justify-content: center;
    transition: opacity 0.15s;
    font-size: 1rem;
  }
  .send-btn:disabled { opacity: 0.35; cursor: default; }
  .send-btn:not(:disabled):hover { opacity: 0.8; }

  /* ── Insights page ── */
  .insights-page { flex: 1; overflow-y: auto; padding: 36px 28px; }
  .insights-page h1 {
    font-family: 'DM Serif Display', serif;
    font-size: 2rem; margin-bottom: 6px;
  }
  .insights-page .subtitle { color: var(--muted); font-size: 0.85rem; margin-bottom: 32px; }

  .load-btn {
    padding: 10px 20px; border-radius: 8px;
    border: 1px solid var(--ink); background: var(--ink);
    color: var(--paper); cursor: pointer; font-family: 'DM Mono', monospace;
    font-size: 0.75rem; letter-spacing: 0.05em; text-transform: uppercase;
    transition: opacity 0.15s; margin-bottom: 32px;
    display: inline-block;
  }
  .load-btn:hover { opacity: 0.75; }

  .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; margin-bottom: 28px; }
  .stat-card {
    background: var(--bot-bg); border: 1px solid var(--border);
    border-radius: 12px; padding: 18px 16px;
  }
  .stat-card .val {
    font-family: 'DM Serif Display', serif;
    font-size: 2.2rem; line-height: 1; margin-bottom: 4px;
  }
  .stat-card .val.accent { color: var(--accent); }
  .stat-card .val.accent2 { color: var(--accent2); }
  .stat-card .label { font-size: 0.75rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; font-family: 'DM Mono', monospace; }

  .section { margin-bottom: 28px; }
  .section h2 {
    font-family: 'DM Serif Display', serif; font-size: 1.15rem;
    margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid var(--border);
  }

  .pattern-item {
    padding: 12px 14px; border-left: 3px solid var(--accent);
    background: var(--bot-bg); margin-bottom: 8px;
    border-radius: 0 8px 8px 0; font-size: 0.88rem; line-height: 1.5;
  }

  .intention-row {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 0; border-bottom: 1px solid var(--cream);
    font-size: 0.87rem;
  }
  .status-badge {
    font-family: 'DM Mono', monospace; font-size: 0.65rem;
    padding: 2px 8px; border-radius: 20px; flex-shrink: 0;
    letter-spacing: 0.04em; text-transform: uppercase;
  }
  .status-badge.pending  { background: #fff3cd; color: #856404; }
  .status-badge.done     { background: #d1e7dd; color: #0a5c36; }
  .status-badge.skipped  { background: #f8d7da; color: #842029; }

  .emotion-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .emotion-chip {
    padding: 5px 12px; border-radius: 20px;
    border: 1px solid var(--border); font-size: 0.8rem;
    background: var(--cream); color: var(--ink);
    font-family: 'DM Mono', monospace; letter-spacing: 0.03em;
  }

  .empty-state {
    text-align: center; padding: 60px 20px;
    color: var(--muted); font-family: 'DM Serif Display', serif;
    font-style: italic; font-size: 1.1rem;
  }
`;

// ── Insights page ─────────────────────────────────────────────────────────────
function InsightsPage({ sessionId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const d = await fetchInsights(sessionId);
      setData(d);
    } catch {
      alert("Could not load insights — make sure the Flask server is running.");
    } finally {
      setLoading(false);
    }
  }

  const s = data?.summary;

  return (
    <div className="insights-page">
      <h1>Behavior Insights</h1>
      <p className="subtitle">Session · {sessionId.slice(0, 8)}…</p>

      <button className="load-btn" onClick={load} disabled={loading}>
        {loading ? "Loading…" : "Load My Insights"}
      </button>

      {data && (
        <>
          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="val">{s.total_intentions}</div>
              <div className="label">Intentions set</div>
            </div>
            <div className="stat-card">
              <div className="val accent2">{s.completed}</div>
              <div className="label">Completed</div>
            </div>
            <div className="stat-card">
              <div className="val accent">{s.skipped}</div>
              <div className="label">Skipped</div>
            </div>
            <div className="stat-card">
              <div className="val">{s.follow_through_rate}%</div>
              <div className="label">Follow-through</div>
            </div>
          </div>

          {/* Patterns */}
          {data.patterns.length > 0 && (
            <div className="section">
              <h2>Patterns</h2>
              {data.patterns.map((p, i) => (
                <div key={i} className="pattern-item">{p}</div>
              ))}
            </div>
          )}

          {/* Emotion breakdown */}
          {Object.keys(data.emotion_breakdown).length > 0 && (
            <div className="section">
              <h2>Emotional Context</h2>
              <div className="emotion-chips">
                {Object.entries(data.emotion_breakdown).map(([emotion, count]) => (
                  <div key={emotion} className="emotion-chip">
                    {emotion} · {count}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Intentions log */}
          <div className="section">
            <h2>Intentions Log</h2>
            {data.intentions.length === 0 ? (
              <div className="empty-state">No intentions tracked yet.</div>
            ) : (
              data.intentions.map((i) => (
                <div key={i.id} className="intention-row">
                  <span className={`status-badge ${i.status}`}>{i.status}</span>
                  <span>{i.action}</span>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="empty-state">
          Have a conversation first, then load your insights.
        </div>
      )}
    </div>
  );
}

// ── Chat page ─────────────────────────────────────────────────────────────────
function ChatPage() {
  const { messages, send, loading, lastIntent } = useChat();
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function submit() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    send(text);
  }

  return (
    <div className="chat-page">
      <div className="messages">
        {messages.map((m) => (
          <div key={m.id} className={`msg-row ${m.role}`}>
            <div className="bubble">{m.content}</div>
          </div>
        ))}

        {loading && (
          <div className="msg-row assistant">
            <div className="typing">
              <span /><span /><span />
            </div>
          </div>
        )}

        {lastIntent?.has_intention && lastIntent?.action && (
          <div className="msg-row assistant" style={{ paddingTop: 0 }}>
            <div className="intent-tag">
              <span className="dot" />
              Intent tracked: {lastIntent.action}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="composer">
        <textarea
          rows={1}
          placeholder="What's on your mind? What are you planning to do?"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
        />
        <button className="send-btn" onClick={submit} disabled={!input.trim() || loading}>
          ↑
        </button>
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("chat");
  const sessionId = useRef(
    localStorage.getItem("coach_session_id") || "—"
  ).current;

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <header className="header">
          <div className="header-logo">
            coach<span>.</span>
          </div>
          <nav className="nav">
            <button className={`nav-btn ${page === "chat" ? "active" : ""}`} onClick={() => setPage("chat")}>Chat</button>
            <button className={`nav-btn ${page === "insights" ? "active" : ""}`} onClick={() => setPage("insights")}>Insights</button>
          </nav>
          <div className="session-pill">{sessionId.slice(0, 8)}</div>
        </header>

        {page === "chat"     && <ChatPage />}
        {page === "insights" && <InsightsPage sessionId={sessionId} />}
      </div>
    </>
  );
}
