const http = require('http');
const fs = require('fs');
const path = require('path');
const { queryAllProviders } = require('./providers');
const { buildMergedAnswer } = require('./merge-engine');

const PORT = process.env.PORT || 3847;
const ROOT = path.join(__dirname, '..');

function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  const config = {
    geminiKey: process.env.GEMINI_API_KEY || '',
    anthropicKey: process.env.ANTHROPIC_API_KEY || '',
    perplexityKey: process.env.PERPLEXITY_API_KEY || '',
    openaiKey: process.env.OPENAI_API_KEY || '',
  };
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    lines.forEach((line) => {
      const [k, ...v] = line.split('=');
      if (!k || !v.length) return;
      const key = k.trim();
      const val = v.join('=').trim().replace(/^["']|["']$/g, '');
      if (key === 'GEMINI_API_KEY') config.geminiKey = val;
      if (key === 'ANTHROPIC_API_KEY') config.anthropicKey = val;
      if (key === 'PERPLEXITY_API_KEY') config.perplexityKey = val;
      if (key === 'OPENAI_API_KEY') config.openaiKey = val;
    });
  }
  return config;
}

const config = loadEnv();

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function serveStatic(req, res) {
  let filePath = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'POST' && req.url === '/api/ask') {
    try {
      const body = await readBody(req);
      const question = (body.question || '').trim();
      const subject = (body.subject || 'Physics').trim();
      const topic = (body.topic || '').trim();

      if (!question || question.length < 5) {
        sendJson(res, 400, { error: 'Please enter a question (at least 5 characters).' });
        return;
      }

      const responses = await queryAllProviders(question, subject, config);
      const merge = buildMergedAnswer(responses, { subject, topic, question });

      sendJson(res, 200, {
        question,
        subject,
        topic,
        responses,
        mergedAnswer: merge.mergedAnswer,
        sections: merge.sections,
        consensusCount: merge.consensusCount,
        providerCount: merge.providerCount,
        hasLiveKeys: !!(config.geminiKey || config.anthropicKey || config.perplexityKey || config.openaiKey),
      });
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      providers: 9,
      liveMode: !!(config.geminiKey || config.anthropicKey || config.perplexityKey || config.openaiKey),
    });
    return;
  }

  if (req.method === 'GET') {
    serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, () => {
  console.log(`www.PhysicsFuture.com running at http://localhost:${PORT}`);
  console.log(`Live AI keys: ${config.geminiKey || config.anthropicKey || config.perplexityKey || config.openaiKey ? 'YES' : 'NO (demo mode)'}`);
});
