# 🗣️ Communication Assessment Agent

A full-stack web app that assesses **written** and **spoken** communication skills, giving
scores + AI feedback on grammar, vocabulary, clarity, tone, fluency and confidence.

- **Backend:** Flask (Python)
- **Frontend:** HTML + CSS + JavaScript (no framework needed)
- **Speech-to-text:** Browser's built-in Web Speech API — **100% free, no key, no install**
- **AI feedback:** Groq API (**free tier**, no credit card) — optional. The app also works
  with **zero API keys** using rule-based scoring only.

---

## 📁 Project Structure

```
communication-assessment-agent/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```

---

## ▶️ How to Run in VS Code

### 1. Open the folder
Open `communication-assessment-agent/` in VS Code.

### 2. Set up the backend
Open a terminal in VS Code (`` Ctrl+` ``) and run:

```bash
cd backend
python -m venv venv

# Activate the virtual environment
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt
```

### 3. (Optional but recommended) Add a FREE Groq API key
Without this, the app still runs — you just get basic rule-based scores instead of
detailed AI feedback.

1. Go to **https://console.groq.com** → sign up free (no credit card).
2. Create an API key.
3. Copy `.env.example` to `.env` inside `backend/`:
   ```bash
   copy .env.example .env      # Windows
   cp .env.example .env        # Mac/Linux
   ```
4. Paste your key into `.env`:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```

### 4. Run the backend
```bash
python app.py
```
You should see: `Running on http://127.0.0.1:5000`

### 5. Run the frontend
Simplest way: install the **"Live Server"** extension in VS Code, then:
- Right-click `frontend/index.html` → **"Open with Live Server"**

(Or just double-click `index.html` to open it directly in **Google Chrome** —
speech recognition requires Chrome or Edge.)

### 6. Use the app
- **Written tab:** Paste any text (email, essay, self-intro) → click "Analyze Text"
- **Spoken tab:** Click "Start Recording" → speak for 20-60 seconds → "Stop Recording" →
  "Analyze Speech"

---

## 🧠 How it Works

| Feature | Written | Spoken |
|---|---|---|
| Input method | Textarea | Browser mic + Web Speech API (free STT) |
| Rule-based metrics | word count, sentence length, vocab richness | words/min, filler word count |
| AI scoring (Groq) | grammar, vocabulary, clarity, tone, structure | fluency, clarity, vocabulary, confidence, grammar |
| Output | 0-100 scores + strengths + improvements + corrected snippet | 0-100 scores + strengths + improvements |

If no `GROQ_API_KEY` is set, both endpoints automatically fall back to
rule-based-only scoring — **the app never breaks due to a missing key.**

---

## 🆓 Why everything here is free

- **Web Speech API** — built into Chrome/Edge, no signup, no key.
- **Groq API free tier** — generous daily request limits on Llama 3.3 models, no credit card required.
- **Flask + vanilla JS** — no paid hosting or libraries needed to run locally.

---

## 🔧 Troubleshooting

- **CORS / "Error: Failed to fetch"** → Make sure `python app.py` is running in a terminal
  before opening the frontend.
- **Mic not working** → Use Google Chrome and allow microphone permission when prompted.
- **"Speech recognition not supported"** → Switch to Chrome or Edge (Firefox/Safari don't
  support the Web Speech API well).
