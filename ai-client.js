const AI_STORAGE = 'pyf_questions';
const API_BASE = (() => {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return '';
  if (window.location.port === '3847') return '';
  // GitHub Pages / static hosting — no Node server; client demo mode
  return '';
})();

const PROVIDER_LABELS = {
  gemini: 'Google Gemini',
  anthropic: 'Anthropic Claude',
  perplexity: 'Perplexity AI',
  copilot: 'Microsoft Copilot',
  jasper: 'Jasper AI',
  copyai: 'Copy.ai',
  grammarly: 'Grammarly Mind',
  github_copilot: 'GitHub Copilot',
  cursor: 'Cursor AI',
};

function saveQuestion(entry) {
  const list = getSavedQuestions();
  list.unshift(entry);
  localStorage.setItem(AI_STORAGE, JSON.stringify(list.slice(0, 50)));
}

function getSavedQuestions() {
  try {
    return JSON.parse(localStorage.getItem(AI_STORAGE)) || [];
  } catch {
    return [];
  }
}

function renderProviderStatus(container, responses) {
  container.innerHTML = responses.map((r) => {
    const label = PROVIDER_LABELS[r.provider] || r.provider;
    const status = r.ok ? (r.mode === 'live' ? '✓ Live' : '✓ Demo') : '✗ Failed';
    const cls = r.ok ? 'provider-ok' : 'provider-fail';
    return `<div class="provider-chip ${cls}"><span>${label}</span><small>${status} · ${r.ms}ms</small></div>`;
  }).join('');
}

function markdownToHtml(text) {
  return text
    .replace(/^# (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h4>$1</h4>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^• (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li><strong>$1.</strong> $2</li>')
    .replace(/(<li>[\s\S]*?<\/li>)/g, (m) => `<ul>${m}</ul>`)
    .replace(/\n---\n[\s\S]*$/m, '')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])/gm, (line) => (line.trim() ? `<p>${line}</p>` : ''));
}

async function askAllAI(payload) {
  const url = `${API_BASE}/api/ask`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }
  return res.json();
}

function clientSideDemoMerge(question, subject, topic) {
  const providers = Object.keys(PROVIDER_LABELS);
  const responses = providers.map((p) => ({
    provider: p,
    ok: true,
    mode: 'demo',
    ms: 120 + Math.floor(Math.random() * 400),
    text: `[${PROVIDER_LABELS[p]}]
Concept: Understand the core principle behind "${question.slice(0, 60)}..." in ${subject}.
Formula: Apply the standard formula for ${topic || 'this topic'} with correct SI units.
Steps: Read the question carefully → identify known/unknown → solve step-by-step → check answer.
Common mistakes: skipping unit conversion and misreading sign conventions.
Exam tip: Revise with NCERT examples plus 5 PYQ-style MCQs.`,
  }));

  const mergedAnswer = `# Merged Answer — ${subject}
${topic ? `**Topic:** ${topic}` : ''}

## Concept
Start by identifying what the question asks and which law or formula applies in ${subject}.

## Formula / Relations
Write the governing equation, define each symbol, and confirm unit consistency.

## Step-by-Step Solution
1. List all given values from the question.
2. Select the correct formula for ${topic || 'the topic'}.
3. Substitute values and solve systematically.
4. Verify units and whether the result is physically reasonable.

## Key Points
• Always draw a diagram for mechanics and ray optics problems.
• For Chemistry, balance concepts with numerical drill.
• Time management: don't spend more than 2 minutes on a single MCQ in practice.

## Common Mistakes
• Unit conversion errors and sign mistakes.
• Using the wrong formula variant (e.g., average vs instantaneous).

## Exam Tip (IIT-JEE / NEET)
Practice 10 mixed questions on this topic under exam time limits.

---
*Merged from 9 AI sources (offline demo mode — start server for live API answers)*`;

  return { responses, mergedAnswer, providerCount: 9, consensusCount: 4, hasLiveKeys: false };
}

function initAskPage() {
  const form = document.getElementById('ask-form');
  const loading = document.getElementById('ask-loading');
  const result = document.getElementById('ask-result');
  const providerGrid = document.getElementById('provider-grid');
  const mergedPreview = document.getElementById('merged-preview');
  const mergedEdit = document.getElementById('merged-edit');
  const saveBtn = document.getElementById('save-answer');
  const copyBtn = document.getElementById('copy-answer');
  const historyEl = document.getElementById('question-history');
  let currentData = null;

  if (!form) return;

  renderHistory(historyEl);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject = form.subject.value;
    const topic = form.topic.value.trim();
    const question = form.question.value.trim();

    if (question.length < 5) return;

    loading.hidden = false;
    result.hidden = true;
    form.querySelector('button[type=submit]').disabled = true;

    try {
      let data;
      try {
        data = await askAllAI({ subject, topic, question });
      } catch {
        data = { ...clientSideDemoMerge(question, subject, topic), question, subject, topic };
      }

      currentData = data;
      renderProviderStatus(providerGrid, data.responses);
      mergedEdit.value = data.mergedAnswer;
      mergedPreview.innerHTML = markdownToHtml(data.mergedAnswer);

      const modeNote = document.getElementById('mode-note');
      if (modeNote) {
        modeNote.textContent = data.hasLiveKeys
          ? `Live mode: ${data.providerCount} AI sources merged (${data.consensusCount} consensus points).`
          : 'Demo mode: add API keys in server/.env and run npm start for live multi-AI answers.';
      }

      loading.hidden = true;
      result.hidden = false;
    } finally {
      form.querySelector('button[type=submit]').disabled = false;
    }
  });

  mergedEdit.addEventListener('input', () => {
    mergedPreview.innerHTML = markdownToHtml(mergedEdit.value);
  });

  saveBtn?.addEventListener('click', () => {
    if (!currentData) return;
    saveQuestion({
      id: Date.now().toString(),
      subject: currentData.subject,
      topic: currentData.topic,
      question: currentData.question,
      answer: mergedEdit.value,
      savedAt: new Date().toISOString(),
    });
    renderHistory(historyEl);
    saveBtn.textContent = 'Saved!';
    setTimeout(() => { saveBtn.textContent = 'Save Final Answer'; }, 2000);
  });

  copyBtn?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(mergedEdit.value);
    copyBtn.textContent = 'Copied!';
    setTimeout(() => { copyBtn.textContent = 'Copy Answer'; }, 1500);
  });
}

function renderHistory(el) {
  if (!el) return;
  const items = getSavedQuestions();
  if (!items.length) {
    el.innerHTML = '<p class="empty-state" style="padding:1rem;">No saved answers yet.</p>';
    return;
  }
  el.innerHTML = items.slice(0, 8).map((q) => `
    <article class="card history-item">
      <p class="post-date">${new Date(q.savedAt).toLocaleString('en-IN')} · ${q.subject}${q.topic ? ' · ' + q.topic : ''}</p>
      <h3>${escapeHtml(q.question.slice(0, 100))}${q.question.length > 100 ? '…' : ''}</h3>
      <button type="button" class="btn btn-sm btn-outline load-history" data-id="${q.id}">Load Answer</button>
    </article>
  `).join('');

  el.querySelectorAll('.load-history').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = getSavedQuestions().find((q) => q.id === btn.dataset.id);
      if (!item) return;
      document.getElementById('merged-edit').value = item.answer;
      document.getElementById('merged-preview').innerHTML = markdownToHtml(item.answer);
      document.getElementById('ask-result').hidden = false;
      document.getElementById('ask-result').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

document.addEventListener('DOMContentLoaded', initAskPage);
