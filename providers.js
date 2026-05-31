const TUTOR_SYSTEM = `You are an expert IIT-JEE and NEET tutor for Indian students.
Answer clearly with these labeled sections when possible:
Concept, Formula, Steps, Common mistakes, Exam tip.
Use simple English, correct physics/chemistry/math units, and exam-focused guidance.
Keep answers concise but complete (under 350 words).`;

const PROVIDER_STYLES = {
  gemini: 'Google Gemini — analytical and structured.',
  anthropic: 'Anthropic Claude — deep reasoning and clarity.',
  perplexity: 'Perplexity — research-oriented with precise facts.',
  openai: 'OpenAI — balanced step-by-step tutoring.',
  copilot: 'Microsoft Copilot style — practical Microsoft-learn tone, numbered steps.',
  jasper: 'Jasper — student-friendly motivational tone.',
  copyai: 'Copy.ai — crisp bullet summaries.',
  grammarly: 'Grammarly Mind — grammar-clear, easy-to-read explanation.',
  github_copilot: 'GitHub Copilot — logical problem decomposition.',
  cursor: 'Cursor AI — structured debugging-style reasoning for problems.',
};

async function callGemini(question, subject, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: `${TUTOR_SYSTEM}\nSubject: ${subject}\nQuestion: ${question}` }],
      }],
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callAnthropic(question, subject, apiKey) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 800,
      system: TUTOR_SYSTEM,
      messages: [{ role: 'user', content: `Subject: ${subject}\nQuestion: ${question}` }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}`);
  const data = await res.json();
  return data.content?.[0]?.text || '';
}

async function callPerplexity(question, subject, apiKey) {
  const res = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'sonar',
      messages: [
        { role: 'system', content: TUTOR_SYSTEM },
        { role: 'user', content: `Subject: ${subject}\nQuestion: ${question}` },
      ],
      max_tokens: 800,
    }),
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callOpenAI(question, subject, apiKey, styleKey = 'openai') {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `${TUTOR_SYSTEM}\nStyle: ${PROVIDER_STYLES[styleKey] || PROVIDER_STYLES.openai}` },
        { role: 'user', content: `Subject: ${subject}\nQuestion: ${question}` },
      ],
      max_tokens: 800,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

function demoResponse(provider, question, subject) {
  const q = question.slice(0, 80);
  return `[${provider} demo mode]
Concept: For "${q}..." in ${subject}, identify given quantities, required unknown, and governing principle first.
Formula: Write the standard relation for this topic and check units.
Steps: (1) List data (2) Select formula (3) Substitute (4) Solve (5) Verify units and reasonableness.
Common mistakes: unit conversion errors and sign mistakes.
Exam tip: Practice 5 similar MCQs from NCERT + PYQs under 8 minutes.`;
}

async function queryProvider(name, config, question, subject) {
  const start = Date.now();
  try {
    let text = '';
    switch (name) {
      case 'gemini':
        if (!config.geminiKey) text = demoResponse('Google Gemini', question, subject);
        else text = await callGemini(question, subject, config.geminiKey);
        break;
      case 'anthropic':
        if (!config.anthropicKey) text = demoResponse('Anthropic Claude', question, subject);
        else text = await callAnthropic(question, subject, config.anthropicKey);
        break;
      case 'perplexity':
        if (!config.perplexityKey) text = demoResponse('Perplexity AI', question, subject);
        else text = await callPerplexity(question, subject, config.perplexityKey);
        break;
      case 'copilot':
      case 'jasper':
      case 'copyai':
      case 'grammarly':
      case 'github_copilot':
      case 'cursor':
        if (!config.openaiKey) text = demoResponse(name.replace(/_/g, ' '), question, subject);
        else text = await callOpenAI(question, subject, config.openaiKey, name);
        break;
      case 'openai':
        if (!config.openaiKey) text = demoResponse('OpenAI', question, subject);
        else text = await callOpenAI(question, subject, config.openaiKey, 'openai');
        break;
      default:
        throw new Error('Unknown provider');
    }
    return {
      provider: name,
      label: PROVIDER_STYLES[name] || name,
      ok: true,
      text,
      ms: Date.now() - start,
      mode: config.geminiKey || config.anthropicKey || config.perplexityKey || config.openaiKey ? 'live' : 'demo',
    };
  } catch (err) {
    return {
      provider: name,
      label: PROVIDER_STYLES[name] || name,
      ok: false,
      error: err.message,
      ms: Date.now() - start,
      mode: 'error',
    };
  }
}

const ALL_PROVIDERS = [
  'gemini',
  'anthropic',
  'perplexity',
  'copilot',
  'jasper',
  'copyai',
  'grammarly',
  'github_copilot',
  'cursor',
];

async function queryAllProviders(question, subject, config) {
  const results = await Promise.all(
    ALL_PROVIDERS.map((name) => queryProvider(name, config, question, subject))
  );
  return results;
}

module.exports = { queryAllProviders, ALL_PROVIDERS, PROVIDER_STYLES };
