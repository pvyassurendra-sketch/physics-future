/**
 * Multi-AI answer merger — combines responses using tutoring-focused rules.
 */

const SECTION_ORDER = [
  'concept',
  'formula',
  'solution',
  'keyPoints',
  'commonMistakes',
  'examTip',
];

function normalize(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function splitSentences(text) {
  return normalize(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
}

function similarity(a, b) {
  const wa = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const wb = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (!wa.size || !wb.size) return 0;
  let overlap = 0;
  wa.forEach((w) => { if (wb.has(w)) overlap += 1; });
  return overlap / Math.max(wa.size, wb.size);
}

function dedupeSentences(sentences, threshold = 0.72) {
  const out = [];
  for (const s of sentences) {
    if (!out.some((existing) => similarity(existing, s) >= threshold)) {
      out.push(s);
    }
  }
  return out;
}

function extractSection(text, labels) {
  for (const label of labels) {
    const re = new RegExp(`(?:^|\\n)\\**\\s*${label}\\**\\s*[:\\-]?\\s*([\\s\\S]*?)(?=\\n\\**|$)`, 'i');
    const m = text.match(re);
    if (m) return normalize(m[1]);
  }
  return '';
}

function scoreSentence(sentence, allSentences) {
  let score = 1;
  const lower = sentence.toLowerCase();
  if (/\b(formula|equation|unit|derive|because|therefore|step)\b/.test(lower)) score += 1.5;
  if (/\b(iit|jee|neet|ncert|exam|marks)\b/.test(lower)) score += 1;
  if (sentence.length > 220) score -= 0.5;
  const support = allSentences.filter((s) => s !== sentence && similarity(s, sentence) > 0.45).length;
  score += support * 0.8;
  return score;
}

function pickBestSentences(pool, max = 6) {
  const ranked = [...pool].sort((a, b) => scoreSentence(b, pool) - scoreSentence(a, pool));
  return dedupeSentences(ranked).slice(0, max);
}

function buildMergedAnswer(responses, meta = {}) {
  const successful = responses.filter((r) => r.ok && r.text);
  if (!successful.length) {
    return {
      mergedAnswer: 'No AI providers returned an answer. Check API keys in server/.env and restart the server.',
      sections: {},
      consensusCount: 0,
      providerCount: 0,
    };
  }

  const allText = successful.map((r) => r.text).join('\n');
  const allSentences = dedupeSentences(
    successful.flatMap((r) => splitSentences(r.text))
  );

  const conceptParts = successful
    .map((r) => extractSection(r.text, ['Concept', 'Understanding', 'Overview', 'Explanation']))
    .filter(Boolean);
  const formulaParts = successful
    .map((r) => extractSection(r.text, ['Formula', 'Formulae', 'Equations', 'Key relations']))
    .filter(Boolean);
  const solutionParts = successful
    .map((r) => extractSection(r.text, ['Solution', 'Steps', 'Working', 'Answer']))
    .filter(Boolean);
  const mistakeParts = successful
    .map((r) => extractSection(r.text, ['Common mistakes', 'Mistakes', 'Pitfalls', 'Watch out']))
    .filter(Boolean);
  const tipParts = successful
    .map((r) => extractSection(r.text, ['Exam tip', 'JEE tip', 'NEET tip', 'Practice tip', 'Tip']))
    .filter(Boolean);

  const concept = pickBestSentences(
    conceptParts.length ? conceptParts.flatMap(splitSentences) : allSentences.slice(0, 8),
    4
  ).join(' ');

  const formula = dedupeSentences(
    formulaParts.length ? formulaParts.flatMap(splitSentences) : allSentences.filter((s) => /[=∝]|\\frac|formula|equation/i.test(s)),
    0.65
  ).slice(0, 4).join('\n');

  const solution = pickBestSentences(
    solutionParts.length ? solutionParts.flatMap(splitSentences) : allSentences.slice(4, 14),
    6
  ).map((s, i) => `${i + 1}. ${s.replace(/^\d+\.\s*/, '')}`).join('\n');

  const keyPoints = pickBestSentences(allSentences, 5)
    .map((s) => `• ${s.replace(/^[-•]\s*/, '')}`)
    .join('\n');

  const commonMistakes = mistakeParts.length
    ? dedupeSentences(mistakeParts.flatMap(splitSentences)).slice(0, 3).map((s) => `• ${s}`).join('\n')
    : '• Rushing without writing given data and units.\n• Mixing up sign conventions in vector problems.\n• Skipping dimensional checks before final answers.';

  const examTip = tipParts.length
    ? dedupeSentences(tipParts.flatMap(splitSentences))[0]
    : `Revise this topic with 10 mixed MCQs under timed conditions for ${meta.subject || 'your exam'}.`;

  const sections = { concept, formula, solution, keyPoints, commonMistakes, examTip };

  const mergedAnswer = [
    `# Merged Answer — ${meta.subject || 'All Subjects'}`,
    meta.topic ? `**Topic:** ${meta.topic}` : '',
    '',
    '## Concept',
    sections.concept || 'See key points below.',
    '',
    sections.formula ? '## Formula / Relations\n' + sections.formula : '',
    '',
    '## Step-by-Step Solution',
    sections.solution || sections.concept,
    '',
    '## Key Points',
    sections.keyPoints,
    '',
    '## Common Mistakes',
    sections.commonMistakes,
    '',
    '## Exam Tip (IIT-JEE / NEET)',
    sections.examTip,
    '',
    '---',
    `*Merged from ${successful.length} AI source(s): ${successful.map((r) => r.provider).join(', ')}*`,
  ].filter(Boolean).join('\n');

  const consensus = allSentences.filter(
    (s) => successful.filter((r) => r.text.includes(s.slice(0, 40))).length >= 2
  );

  return {
    mergedAnswer,
    sections,
    consensusCount: consensus.length,
    providerCount: successful.length,
  };
}

module.exports = { buildMergedAnswer, dedupeSentences, normalize };
