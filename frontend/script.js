const API_BASE = "http://localhost:5000/api";

// ---------------- TAB SWITCHING ----------------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab + "-tab").classList.add("active");
  });
});

// ---------------- SCORE COLOR HELPER ----------------
function scoreColor(score) {
  if (score >= 75) return "#16a34a";
  if (score >= 50) return "#d97706";
  return "#dc2626";
}

function renderScoreRow(name, value) {
  return `
    <div class="score-row">
      <div class="name">${name}</div>
      <div class="bar-bg"><div class="bar-fill" style="width:${value}%; background:${scoreColor(value)}"></div></div>
      <div class="score-val">${value}</div>
    </div>`;
}

function renderList(items) {
  return items.map((i) => `<li>${i}</li>`).join("");
}

// ================= WRITTEN COMMUNICATION =================
const textInput = document.getElementById("textInput");
const analyzeTextBtn = document.getElementById("analyzeTextBtn");
const textLoading = document.getElementById("textLoading");
const textResults = document.getElementById("textResults");

analyzeTextBtn.addEventListener("click", async () => {
  const text = textInput.value.trim();
  if (text.split(/\s+/).length < 5) {
    alert("Please enter at least 5 words.");
    return;
  }

  textResults.classList.add("hidden");
  textLoading.classList.remove("hidden");
  analyzeTextBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/assess-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    renderTextResults(data);
  } catch (err) {
    textResults.innerHTML = `<p style="color:red">Error: ${err.message}. Is the backend running on port 5000?</p>`;
    textResults.classList.remove("hidden");
  } finally {
    textLoading.classList.add("hidden");
    analyzeTextBtn.disabled = false;
  }
});

function renderTextResults(data) {
  const s = data.scores;
  const m = data.metrics;

  textResults.innerHTML = `
    <div class="overall-score">
      <div class="num" style="color:${scoreColor(data.overall_score)}">${data.overall_score}</div>
      <div class="label">Overall Communication Score / 100</div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card"><div class="val">${m.word_count}</div><div class="lbl">Words</div></div>
      <div class="metric-card"><div class="val">${m.avg_sentence_length}</div><div class="lbl">Avg Sentence Length</div></div>
      <div class="metric-card"><div class="val">${m.vocab_richness_pct}%</div><div class="lbl">Vocabulary Richness</div></div>
      <div class="metric-card"><div class="val">${m.long_sentences}</div><div class="lbl">Long Sentences</div></div>
    </div>

    ${renderScoreRow("Grammar", s.grammar_score)}
    ${renderScoreRow("Vocabulary", s.vocabulary_score)}
    ${renderScoreRow("Clarity", s.clarity_score)}
    ${renderScoreRow("Tone", s.tone_score)}
    ${renderScoreRow("Structure", s.structure_score)}

    <div class="feedback-block">
      <h4>✅ Strengths</h4>
      <ul>${renderList(s.strengths || [])}</ul>
      <h4>📌 Areas to Improve</h4>
      <ul>${renderList(s.improvements || [])}</ul>
      ${s.corrected_snippet ? `<h4>✏️ Suggested Correction</h4><p>${s.corrected_snippet}</p>` : ""}
    </div>

    <div class="summary-box">${s.summary}</div>
  `;
  textResults.classList.remove("hidden");
}

// ================= SPOKEN COMMUNICATION =================
const recordBtn = document.getElementById("recordBtn");
const timerEl = document.getElementById("timer");
const liveTranscriptEl = document.getElementById("liveTranscript");
const analyzeSpeechBtn = document.getElementById("analyzeSpeechBtn");
const speechLoading = document.getElementById("speechLoading");
const speechResults = document.getElementById("speechResults");

let recognition = null;
let isRecording = false;
let finalTranscript = "";
let startTime = null;
let timerInterval = null;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  recordBtn.disabled = true;
  recordBtn.textContent = "Speech recognition not supported in this browser";
} else {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcriptPiece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcriptPiece + " ";
      } else {
        interim += transcriptPiece;
      }
    }
    liveTranscriptEl.textContent = finalTranscript + interim;
  };

  recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
  };

  recognition.onend = () => {
    if (isRecording) recognition.start(); // auto-restart if browser stops it early
  };
}

recordBtn.addEventListener("click", () => {
  if (!isRecording) {
    finalTranscript = "";
    liveTranscriptEl.textContent = "";
    analyzeSpeechBtn.disabled = true;
    speechResults.classList.add("hidden");

    recognition.start();
    isRecording = true;
    startTime = Date.now();
    recordBtn.textContent = "⏹️ Stop Recording";

    timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
      const secs = String(elapsed % 60).padStart(2, "0");
      timerEl.textContent = `${mins}:${secs}`;
    }, 500);
  } else {
    isRecording = false;
    recognition.stop();
    clearInterval(timerInterval);
    recordBtn.textContent = "🎙️ Start Recording";
    if (finalTranscript.trim().split(/\s+/).length >= 5) {
      analyzeSpeechBtn.disabled = false;
    }
  }
});

analyzeSpeechBtn.addEventListener("click", async () => {
  const durationSeconds = (Date.now() - startTime) / 1000;

  speechResults.classList.add("hidden");
  speechLoading.classList.remove("hidden");
  analyzeSpeechBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/assess-speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript: finalTranscript.trim(), duration_seconds: durationSeconds }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    renderSpeechResults(data);
  } catch (err) {
    speechResults.innerHTML = `<p style="color:red">Error: ${err.message}. Is the backend running on port 5000?</p>`;
    speechResults.classList.remove("hidden");
  } finally {
    speechLoading.classList.add("hidden");
    analyzeSpeechBtn.disabled = false;
  }
});

function renderSpeechResults(data) {
  const s = data.scores;
  const m = data.metrics;

  speechResults.innerHTML = `
    <div class="overall-score">
      <div class="num" style="color:${scoreColor(data.overall_score)}">${data.overall_score}</div>
      <div class="label">Overall Communication Score / 100</div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card"><div class="val">${m.words_per_minute}</div><div class="lbl">Words / Min (${m.pace_label})</div></div>
      <div class="metric-card"><div class="val">${m.filler_word_count}</div><div class="lbl">Filler Words</div></div>
      <div class="metric-card"><div class="val">${m.duration_seconds}s</div><div class="lbl">Duration</div></div>
      <div class="metric-card"><div class="val">${m.word_count}</div><div class="lbl">Total Words</div></div>
    </div>

    ${renderScoreRow("Fluency", s.fluency_score)}
    ${renderScoreRow("Clarity", s.clarity_score)}
    ${renderScoreRow("Vocabulary", s.vocabulary_score)}
    ${renderScoreRow("Confidence", s.confidence_score)}
    ${renderScoreRow("Grammar", s.grammar_score)}

    <div class="feedback-block">
      <h4>✅ Strengths</h4>
      <ul>${renderList(s.strengths || [])}</ul>
      <h4>📌 Areas to Improve</h4>
      <ul>${renderList(s.improvements || [])}</ul>
    </div>

    <div class="summary-box">${s.summary}</div>
  `;
  speechResults.classList.remove("hidden");
}
