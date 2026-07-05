import os
import re
import json
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# -----------------------------
# ENV CONFIG (FIXED)
# -----------------------------
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.3-70b-versatile"

FILLER_WORDS = [
    "um", "uh", "umm", "uhh", "like", "you know", "actually",
    "basically", "literally", "so yeah", "i mean", "kind of", "sort of"
]


# -----------------------------
# SAFE LLM CALL
# -----------------------------
def call_llm(prompt: str):
    if not GROQ_API_KEY:
        return None

    try:
        resp = requests.post(
            GROQ_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a strict communication evaluator. "
                            "Return ONLY valid JSON. No markdown. No explanation."
                        )
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
                "max_tokens": 700,
            },
            timeout=30,
        )

        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]

        # safer cleanup
        content = content.strip().replace("```json", "").replace("```", "").strip()

        return json.loads(content)

    except Exception as e:
        print("LLM error → fallback used:", e)
        return None


# -----------------------------
# TEXT METRICS
# -----------------------------
def rule_based_text_metrics(text: str):
    words = re.findall(r"\b[a-zA-Z']+\b", text)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]

    word_count = len(words)
    sentence_count = max(len(sentences), 1)

    avg_sentence_len = round(word_count / sentence_count, 1)

    unique_words = len(set(w.lower() for w in words))
    vocab_richness = round((unique_words / max(word_count, 1)) * 100, 1)

    long_sentences = sum(1 for s in sentences if len(s.split()) > 28)

    return {
        "word_count": word_count,
        "sentence_count": sentence_count,
        "avg_sentence_length": avg_sentence_len,
        "vocab_richness_pct": vocab_richness,
        "long_sentences": long_sentences,
    }


# -----------------------------
# TEXT API
# -----------------------------
@app.route("/api/assess-text", methods=["POST"])
def assess_text():
    data = request.get_json(force=True)
    text = (data.get("text") or "").strip()

    if len(text.split()) < 5:
        return jsonify({"error": "Minimum 5 words required"}), 400

    metrics = rule_based_text_metrics(text)

    prompt = f"""
Return ONLY JSON:

{{
  "grammar_score": 0-100,
  "vocabulary_score": 0-100,
  "clarity_score": 0-100,
  "tone_score": 0-100,
  "structure_score": 0-100,
  "strengths": [],
  "improvements": [],
  "corrected_snippet": "",
  "summary": ""
}}

TEXT:
\"\"\"{text}\"\"\"
"""

    llm_result = call_llm(prompt)

    if not llm_result:
        llm_result = {
            "grammar_score": 70,
            "vocabulary_score": min(100, int(metrics["vocab_richness_pct"])),
            "clarity_score": max(40, 100 - metrics["long_sentences"] * 8),
            "tone_score": 70,
            "structure_score": 70,
            "strengths": ["Clear communication attempt"],
            "improvements": ["Add GROQ API key for AI feedback"],
            "corrected_snippet": "",
            "summary": "Fallback mode (no AI key configured)",
        }

    overall = round(sum([
        llm_result["grammar_score"],
        llm_result["vocabulary_score"],
        llm_result["clarity_score"],
        llm_result["tone_score"],
        llm_result["structure_score"],
    ]) / 5)

    return jsonify({
        "metrics": metrics,
        "scores": llm_result,
        "overall_score": overall
    })


# -----------------------------
# SPEECH METRICS
# -----------------------------
def compute_speech_metrics(transcript: str, duration: float):
    words = re.findall(r"\b[a-zA-Z']+\b", transcript)

    word_count = len(words)
    duration = max(duration, 1)

    wpm = round((word_count / duration) * 60, 1)

    lower = transcript.lower()

    filler_count = sum(
        len(re.findall(r"\b" + re.escape(f) + r"\b", lower))
        for f in FILLER_WORDS
    )

    filler_rate = round((filler_count / max(word_count, 1)) * 100, 1)

    pace_label = (
        "Slow" if wpm < 110 else
        "Fast" if wpm > 160 else
        "Ideal"
    )

    return {
        "word_count": word_count,
        "duration_seconds": round(duration, 1),
        "words_per_minute": wpm,
        "pace_label": pace_label,
        "filler_word_count": filler_count,
        "filler_rate_pct": filler_rate,
    }


# -----------------------------
# SPEECH API
# -----------------------------
@app.route("/api/assess-speech", methods=["POST"])
def assess_speech():
    data = request.get_json(force=True)

    transcript = (data.get("transcript") or "").strip()
    duration = float(data.get("duration_seconds") or 0)

    if len(transcript.split()) < 5:
        return jsonify({"error": "Speech too short"}), 400

    metrics = compute_speech_metrics(transcript, duration)

    prompt = f"""
Return ONLY JSON:

{{
  "fluency_score": 0-100,
  "clarity_score": 0-100,
  "vocabulary_score": 0-100,
  "confidence_score": 0-100,
  "grammar_score": 0-100,
  "strengths": [],
  "improvements": [],
  "summary": ""
}}

Context:
WPM: {metrics['words_per_minute']} ({metrics['pace_label']})
Filler rate: {metrics['filler_rate_pct']}%

Transcript:
\"\"\"{transcript}\"\"\"
"""

    llm_result = call_llm(prompt)

    if not llm_result:
        llm_result = {
            "fluency_score": 90 if metrics["pace_label"] == "Ideal" else 65,
            "clarity_score": max(40, 100 - metrics["filler_rate_pct"] * 3),
            "vocabulary_score": 70,
            "confidence_score": 70,
            "grammar_score": 70,
            "strengths": ["Spoke continuously"],
            "improvements": ["Use Groq API for deeper analysis"],
            "summary": "Fallback analysis only",
        }

    overall = round(sum([
        llm_result["fluency_score"],
        llm_result["clarity_score"],
        llm_result["vocabulary_score"],
        llm_result["confidence_score"],
        llm_result["grammar_score"],
    ]) / 5)

    return jsonify({
        "metrics": metrics,
        "scores": llm_result,
        "overall_score": overall
    })


# -----------------------------
# HEALTH CHECK
# -----------------------------
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "llm_configured": bool(GROQ_API_KEY)
    })


# -----------------------------
# RUN (FIXED DEBUG ISSUE)
# -----------------------------
if __name__ == "__main__":
    app.run(debug=True, use_reloader=False, port=5000)