# Behavior-Aware AI Coach

## Project Structure
```
behavior-coach/
├── backend/
│   ├── app.py            ← Flask API (intent extraction, follow-up, insights)
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx       ← Chat + Insights UI
    │   ├── main.jsx
    │   ├── api.js        ← Fetch helpers
    │   └── hooks/
    │       └── useChat.js
    ├── index.html
    ├── vite.config.js    ← Proxies /api → Flask
    └── package.json
```

## Quick Start

### 1 — Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
# → running on http://localhost:5000
```

### 2 — Frontend
```bash
cd frontend
npm install
npm run dev
# → running on http://localhost:3000
```

Open http://localhost:3000.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/chat` | Send a message, get a reply + intent |
| GET  | `/api/insights/<session_id>` | Follow-through stats + patterns |
| GET  | `/api/sessions/<session_id>/messages` | Full message history |
| GET  | `/api/health` | Health check |

---

## Swapping in Real AI (Day 3 task)

In `backend/app.py`, three functions are marked for replacement:

1. **`extract_intent(text)`** — call Claude with a structured prompt to return `{ emotion, action, has_intention }`
2. **`detect_followup(text, intention)`** — call Claude to check if user is reporting on a past intention
3. **`generate_response(...)`** — call Claude with full behavioral context to generate a coaching reply

Example Claude call stub:
```python
import anthropic

client = anthropic.Anthropic(api_key="YOUR_KEY")

def extract_intent(text):
    msg = client.messages.create(
        model="claude-opus-4-5",
        max_tokens=256,
        system="Extract intent from the user message. Return JSON only: { emotion, action, has_intention }",
        messages=[{"role": "user", "content": text}]
    )
    return json.loads(msg.content[0].text)
```

---

## Database (Day 2 upgrade)

Replace the in-memory `db` dict in `app.py` with Supabase:
- Install: `pip install supabase`
- Create tables: `events`, `intentions`, `outcomes`, `messages`
- Swap `db["events"].append(...)` with `supabase.table("events").insert(...).execute()`
