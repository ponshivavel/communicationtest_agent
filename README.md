Communication Assessment AgentA full-stack web app that assesses written and spoken communication skills, giving scores + AI feedback on grammar, vocabulary, clarity, tone, fluency, and confidence.Backend: Flask (Python)Frontend: HTML + CSS + JavaScript (no framework needed)Speech-to-text: Browser's built-in Web Speech API — 100% free, no key, no installAI feedback: Groq API (free tier, no credit card) — optional. The app also works with zero API keys using rule-based scoring only.📁 Project Structurecommunication-assessment-agent/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
▶️ How to Run in VS Code1. Open the folderOpen communication-assessment-agent/ in VS Code.2. Set up the backendOpen a terminal in VS Code (Ctrl+`) and run:Bashcd backend
python -m venv venv

# Activate the virtual environment
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt
3. (Optional but recommended) Add a FREE Groq API keyWithout this, the app still runs — you just get basic rule-based scores instead of detailed AI feedback.Go to https://console.groq.com → sign up free (no credit card).Create an API key.Copy .env.example to .env inside backend/:Bashcopy .env.example .env      # Windows
cp .env.example .env        # Mac/Linux
Paste your key into .env:GROQ_API_KEY=gsk_your_key_here
4. Run the backendBashpython app.py
You should see: Running on [http://127.0.0.1:5000](http://127.0.0.1:5000)5. Run the frontendSimplest way: install the "Live Server" extension in VS Code, then:Right-click frontend/index.html → "Open with Live Server"(Or just double-click index.html to open it directly in Google Chrome — speech recognition requires Chrome or Edge.)6. Use the appWritten tab: Paste any text (email, essay, self-intro) → click "Analyze Text"Spoken tab: Click "Start Recording" → speak for 20-60 seconds → "Stop Recording" → "Analyze Speech"🧠 How it WorksFeatureWrittenSpokenInput methodTextareaBrowser mic + Web Speech API (free STT)Rule-based metricsWord count, sentence length, vocab richnessWords/min, filler word countAI scoring (Groq)Grammar, vocabulary, clarity, tone, structureFluency, clarity, vocabulary, confidence, grammarOutput0-100 scores + strengths + improvements + corrected snippet0-100 scores + strengths + improvementsNote: If no GROQ_API_KEY is set, both endpoints automatically fall back to rule-based-only scoring — the app never breaks due to a missing key.🆓 Why everything here is freeWeb Speech API — built into Chrome/Edge, no signup, no key.Groq API free tier — generous daily request limits on Llama 3.3 models, no credit card required.Flask + vanilla JS — no paid hosting or libraries needed to run locally.🔧 TroubleshootingCORS / "Error: Failed to fetch" → Make sure python app.py is running in a terminal before opening the frontend.Mic not working → Use Google Chrome and allow microphone permission when prompted."Speech recognition not supported" → Switch to Chrome or Edge (Firefox/Safari don't support the Web Speech API well).🧠 Deep Dive: Under the Hood1. LLM UsageModel: Groq API — running Llama 3.3 70B Versatile (llama-3.3-70b-versatile)Cost: Free tier, no credit card requiredUtilization: Used by 2 of the 6 agents: ToneAgent (written) and ConfidenceAgent (spoken).Endpoint: Called via Groq's OpenAI-compatible REST endpoint: [https://api.groq.com/openai/v1/chat/completions](https://api.groq.com/openai/v1/chat/completions)Temperature: Set to 0.3 (low, for consistent/deterministic scoring rather than creative variation).The other 4 agents (GrammarAgent, VocabularyAgent, ClarityAgent, FluencyAgent) don't use an LLM at all — they're pure algorithms. This is a deliberate design choice: only use the LLM where judgment is needed (tone, confidence), not where counting suffices (grammar rules, word stats).2. Algorithms Used (per agent)AgentAlgorithm / TechniqueGrammarAgentCalls LanguageTool's rule-based grammar engine; computes error_density = issues / word_count, scores as 100 - error_density × 400VocabularyAgentType-Token Ratio (unique words ÷ total words) for lexical variety; average word length as a sophistication proxy; ratio of words outside a common-word listClarityAgentRegex-based passive voice detection (is/are/was/were + verb+ed pattern); sentence-length distribution; keyword matching against a transition-word listFluencyAgentwords_per_minute = (word_count / duration_seconds) × 60; regex counting of filler words (um, uh, like, etc.); penalty function based on deviation from ideal 110–160 WPM rangeToneAgent / ConfidenceAgentLLM-based semantic judgment (the LLM itself does the reasoning)3. Technical StackBackend: Python 3, Flask, Flask-CORSFrontend: Vanilla HTML/CSS/JavaScript (no framework)Speech-to-text: Browser's native Web Speech API (webkitSpeechRecognition) — client-side, free, real-timeGrammar API: LanguageTool public REST APILLM API: Groq (Llama 3.3 70B)Architecture pattern: Multi-agent orchestration (BaseAgent contract → specialized agents → Orchestrator aggregates)4. Exact Prompts + Expected OutputToneAgent prompt (sent to Groq):Analyze the TONE and overall impression of this written communication sample.
Return ONLY this JSON (no markdown, no extra text):
{
  "tone_score": <0-100 integer>,
  "strengths": ["point1", "point2"],
  "improvements": ["point1", "point2"],
  "corrected_snippet": "...",
  "summary": "..."
}
[+ context: grammar_score, vocabulary_score, clarity_score from other agents]
TEXT: """<user's text>"""
ConfidenceAgent prompt (sent to Groq):Analyze this SPOKEN transcript for confidence, assertiveness and clarity of delivery.
Return ONLY this JSON (no markdown, no extra text):
{
  "confidence_score": <0-100 integer>,
  "clarity_score": <0-100 integer>,
  "strengths": [...],
  "improvements": [...],
  "summary": "..."
}
[+ context: wpm, pace_label, filler_word_count from FluencyAgent]
TRANSCRIPT: """<speech transcript>"""
