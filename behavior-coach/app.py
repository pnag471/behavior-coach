from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import uuid
import json
import re

app = Flask(__name__)
CORS(app)

# ── In-memory store (swap for Supabase later) ────────────────────────────────
db = {
    "events":     [],   # { id, session_id, situation, emotion, timestamp }
    "intentions": [],   # { id, event_id, session_id, action, status: pending|done|skipped }
    "outcomes":   [],   # { id, intention_id, session_id, completed: bool, timestamp }
    "messages":   [],   # { id, session_id, role, content, timestamp }
}

# ── Mock NLP helpers (replace with real Claude API calls later) ───────────────

def extract_intent(text: str) -> dict:
    """
    Mock intent extractor. Returns structured data from user message.
    Replace the body of this function with a Claude API call.
    """
    text_lower = text.lower()

    # Emotion detection (naive keyword scan)
    emotion = "neutral"
    for e in ["anxious", "nervous", "scared", "worried"]:
        if e in text_lower: emotion = "anxious"; break
    for e in ["frustrated", "angry", "annoyed"]:
        if e in text_lower: emotion = "frustrated"; break
    for e in ["sad", "down", "depressed", "unhappy"]:
        if e in text_lower: emotion = "sad"; break
    for e in ["excited", "happy", "great", "amazing"]:
        if e in text_lower: emotion = "positive"; break

    # Action extraction (looks for "I will / I'm going to / I plan to / I want to")
    action = None
    patterns = [
        r"i(?:'m going to| will| plan to| want to| need to)\s+(.+?)(?:\.|$)",
        r"going to\s+(.+?)(?:\.|$)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text_lower)
        if match:
            action = match.group(1).strip()
            break

    return {
        "emotion": emotion,
        "action": action,
        "has_intention": action is not None,
    }


def detect_followup(text: str, pending_intention: dict) -> dict:
    """
    Mock follow-up detector. Checks if the user is reporting on a past intention.
    Replace the body with a Claude API call for better accuracy.
    """
    text_lower = text.lower()
    positive = any(w in text_lower for w in ["did it", "did that", "i did", "completed", "finished", "done", "followed through", "actually went"])
    negative = any(w in text_lower for w in ["didn't", "did not", "couldn't", "never", "skipped", "forgot", "avoided", "didn't do"])

    if positive:
        return {"is_followup": True, "completed": True}
    if negative:
        return {"is_followup": True, "completed": False}
    return {"is_followup": False}


def generate_response(text: str, intent: dict, session_id: str, pending: list) -> str:
    """
    Mock response generator. Returns a coaching reply.
    Replace this with a Claude API call, passing in intent + behavior history as context.
    """
    # Check if this message is a follow-up on a pending intention
    for intention in pending:
        followup = detect_followup(text, intention)
        if followup["is_followup"]:
            completed = followup["completed"]
            # Record outcome
            outcome = {
                "id": str(uuid.uuid4()),
                "intention_id": intention["id"],
                "session_id": session_id,
                "completed": completed,
                "timestamp": datetime.utcnow().isoformat(),
            }
            db["outcomes"].append(outcome)
            intention["status"] = "done" if completed else "skipped"

            if completed:
                return (
                    f"That's great — you followed through on '{intention['action']}'. "
                    "Following through consistently is how change actually sticks. "
                    "What's on your mind now?"
                )
            else:
                return (
                    f"Thanks for being honest about '{intention['action']}'. "
                    "Avoidance is useful data, not failure. What got in the way? "
                    "Understanding the blocker is the first step to working around it."
                )

    # New message — extract intent and respond
    if intent["has_intention"] and intent["action"]:
        # Store the event + intention
        event_id = str(uuid.uuid4())
        db["events"].append({
            "id": event_id,
            "session_id": session_id,
            "situation": text,
            "emotion": intent["emotion"],
            "timestamp": datetime.utcnow().isoformat(),
        })
        intention_id = str(uuid.uuid4())
        db["intentions"].append({
            "id": intention_id,
            "event_id": event_id,
            "session_id": session_id,
            "action": intent["action"],
            "status": "pending",
        })

        emotion_note = {
            "anxious":    "It makes sense to feel anxious here — that's your mind flagging something important.",
            "frustrated": "Frustration usually means you care a lot about this. That's worth something.",
            "sad":        "That sounds heavy. Be patient with yourself.",
            "positive":   "Love the energy going into this.",
            "neutral":    "",
        }.get(intent["emotion"], "")

        return (
            f"{emotion_note} So your plan is to {intent['action']}. "
            "I'll check back in with you on that. When you've given it a shot — "
            "or if something gets in the way — come back and let me know how it went."
        ).strip()

    # General conversation
    return (
        "Tell me more. What's the situation, and what are you thinking of doing about it? "
        "The more specific you are, the better I can help you think it through."
    )


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    session_id = data.get("session_id") or str(uuid.uuid4())
    text = data.get("message", "").strip()

    if not text:
        return jsonify({"error": "Empty message"}), 400

    # Save user message
    db["messages"].append({
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "role": "user",
        "content": text,
        "timestamp": datetime.utcnow().isoformat(),
    })

    # Get pending intentions for this session
    pending = [i for i in db["intentions"] if i["session_id"] == session_id and i["status"] == "pending"]

    intent = extract_intent(text)
    reply = generate_response(text, intent, session_id, pending)

    # Save assistant message
    db["messages"].append({
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "role": "assistant",
        "content": reply,
        "timestamp": datetime.utcnow().isoformat(),
    })

    return jsonify({
        "session_id": session_id,
        "reply": reply,
        "intent": intent,
    })


@app.route("/api/insights/<session_id>", methods=["GET"])
def insights(session_id):
    intentions = [i for i in db["intentions"] if i["session_id"] == session_id]
    outcomes   = [o for o in db["outcomes"]   if o["session_id"] == session_id]

    total     = len(intentions)
    completed = sum(1 for o in outcomes if o["completed"])
    skipped   = sum(1 for o in outcomes if not o["completed"])
    pending   = total - len(outcomes)

    follow_through_rate = round((completed / total * 100) if total > 0 else 0)

    # Emotion breakdown
    events = [e for e in db["events"] if e["session_id"] == session_id]
    emotion_counts = {}
    for e in events:
        emotion_counts[e["emotion"]] = emotion_counts.get(e["emotion"], 0) + 1

    # Pattern detection
    patterns = []
    if total > 1 and skipped > completed:
        patterns.append("You tend to set intentions but struggle to follow through — worth exploring what's blocking you.")
    if completed > 0 and completed >= skipped:
        patterns.append("You have a solid follow-through rate. Keep building on that momentum.")
    if "anxious" in emotion_counts and emotion_counts["anxious"] > 1:
        patterns.append("Anxiety shows up frequently in your entries. Consider what situations trigger it.")

    return jsonify({
        "session_id": session_id,
        "summary": {
            "total_intentions": total,
            "completed": completed,
            "skipped": skipped,
            "pending": pending,
            "follow_through_rate": follow_through_rate,
        },
        "emotion_breakdown": emotion_counts,
        "patterns": patterns,
        "intentions": intentions,
    })


@app.route("/api/sessions/<session_id>/messages", methods=["GET"])
def get_messages(session_id):
    msgs = [m for m in db["messages"] if m["session_id"] == session_id]
    return jsonify({"messages": msgs})


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "timestamp": datetime.utcnow().isoformat()})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
