require('dotenv').config();
const express = require('express');
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.MODEL || 'gpt-5.4-mini';
const DATA_FILE = path.join(__dirname, 'data', 'labs.json');

// Pricing per 1M tokens
const PRICING = {
  'gpt-5.4':      { input: 2.50, output: 15.00 },
  'gpt-5.4-mini': { input: 0.75, output: 4.50  },
  'gpt-5.4-nano': { input: 0.20, output: 1.25  },
};

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to load state from ${DATA_FILE}: ${err.message}`);
  }
}

function saveState(state) {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function calcCost(state) {
  const p = PRICING[state.config.model] || PRICING['gpt-5.4-mini'];
  const inputCost  = (state.config.tokensUsed.input  / 1_000_000) * p.input;
  const outputCost = (state.config.tokensUsed.output / 1_000_000) * p.output;
  return Math.round((inputCost + outputCost) * 100) / 100;
}

function addTokens(state, labId, usage) {
  state.config.tokensUsed.input  += usage.prompt_tokens;
  state.config.tokensUsed.output += usage.completion_tokens;
  state.config.costUsd = calcCost(state);
  const lab = state.labs.find(l => l.id === labId);
  if (lab) {
    lab.tokens.input  += usage.prompt_tokens;
    lab.tokens.output += usage.completion_tokens;
  } else {
    console.warn(`addTokens: unknown labId "${labId}" — per-lab tokens not updated`);
  }
}

function loadPrompt(filename) {
  return fs.readFileSync(path.join(__dirname, 'prompts', filename), 'utf8');
}

const TIMEOUT_MS = 120_000; // 2 minutes per call

async function callOpenAI(systemPrompt, userMessage, signal, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    // Combine caller signal with a per-attempt timeout
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(new Error('OpenAI call timed out')), TIMEOUT_MS);
    const signals = [timeoutController.signal];
    if (signal) signals.push(signal);
    const combined = AbortSignal.any ? AbortSignal.any(signals) : timeoutController.signal;

    try {
      const response = await openai.chat.completions.create({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userMessage  },
        ],
        // gpt-5.4-mini: low reasoning is enough for structured content generation
      }, { signal: combined });
      clearTimeout(timeoutId);
      return response;
    } catch (err) {
      clearTimeout(timeoutId);
      if (signal && signal.aborted) throw new Error('Stopped by user');
      if (attempt === retries) throw err;
      const wait = 1000 * Math.pow(2, attempt); // 2s, 4s backoff
      console.log(`OpenAI error (attempt ${attempt}), retrying in ${wait}ms...`);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

async function callReview(systemPrompt, userMessage) {
  const ac = new AbortController();
  const timeout = setTimeout(() => ac.abort(), 30_000);
  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userMessage },
      ],
    }, { signal: ac.signal });
    clearTimeout(timeout);
    return response.choices[0].message.content.trim();
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

async function generateLab(labId, feedbackContext = null, signal = new AbortController().signal) {
  const state = loadState();
  const lab = state.labs.find(l => l.id === labId);
  if (!lab) return;

  lab.status = 'generating';
  lab.error = null;
  saveState(state);
  console.log(`Generating: ${lab.id} — ${lab.title}`);

  try {
    const PROMPT_BY_TRACK = {
      iot:  'combined-system.md',
      ai:   'ai-combined-system.md',
      aiot: 'aiot-combined-system.md',
    };
    const promptFile = PROMPT_BY_TRACK[lab.track] || 'combined-system.md';
    const combinedSystem = loadPrompt(promptFile);

    const TRACK_LABEL = {
      iot:  'IoT (Arduino/ESP32, Wokwi симулятор)',
      ai:   'Жасанды интеллект',
      aiot: 'AIoT (Teachable Machine + Arduino/ESP32, Wokwi симулятор)',
    };
    const trackLabel = TRACK_LABEL[lab.track] || lab.track;
    const metaLine = lab.meta
      ? `\nКонфигурация: МК=${lab.meta.board}, TM=${lab.meta.tmType}, cloud=${lab.meta.cloud}`
      : '';
    const baseContext = `Трек: ${trackLabel}\nСынып: ${lab.class}\nТақырып: ${lab.topic}\nЗертханалық жұмыс №${lab.labNumber}: ${lab.title}${metaLine}`;

    const userMsg = feedbackContext
      ? `${baseContext}\n\n<regeneration_context>\nБұрынғы нұсқада проблемалар болды:\nТегтер: ${feedbackContext.tags.join(', ')}\nПікір: ${feedbackContext.comment}\n\nОсы мәселелерді шеш және жақсартылған нұсқаны жаз.\n</regeneration_context>`
      : baseContext;

    const response = await callOpenAI(combinedSystem, userMsg, signal);
    const content = response.choices[0].message.content;

    // Parse AI output — supports all known formats the model might produce
    const blocks = [];

    // Format 1: <METHOD>...</METHOD> <PRACTICE>...</PRACTICE>
    const methodTag   = content.match(/<METHOD>([\s\S]*?)<\/METHOD>/);
    const practiceTag = content.match(/<PRACTICE>([\s\S]*?)<\/PRACTICE>/);
    if (methodTag)   blocks.push(methodTag[1].trim());
    if (practiceTag) blocks.push(practiceTag[1].trim());

    // Format 2: ```method.md ... ``` / ```practice.md ... ```
    if (blocks.length < 2) {
      const m = content.match(/```method\.md\n([\s\S]*?)```/);
      const p = content.match(/```practice\.md\n([\s\S]*?)```/);
      if (m) blocks.push(m[1].trim());
      if (p) blocks.push(p[1].trim());
    }

    // Format 3: ```markdown blocks (the nested ``` issue — grab by position)
    if (blocks.length < 2) {
      const parts = content.split(/^```markdown\s*$/m);
      for (let i = 1; i < parts.length; i++) {
        const end = parts[i].indexOf('\n```');
        blocks.push(end !== -1 ? parts[i].slice(0, end).trim() : parts[i].trim());
      }
    }

    // Format 4: any two ``` fenced blocks as last resort
    if (blocks.length < 2) {
      const fence = /```[^\n]*\n([\s\S]*?)```/g;
      let m;
      while ((m = fence.exec(content)) !== null) blocks.push(m[1].trim());
    }

    if (blocks.length < 2) {
      throw new Error('AI failed to produce two content blocks. Raw output: ' + content.substring(0, 200) + '...');
    }

    const stateFinal = loadState();
    const labFinal = stateFinal.labs.find(l => l.id === labId);
    labFinal.method = blocks[0];
    labFinal.practice = blocks[1];
    labFinal.status = 'review';
    labFinal.feedback = null;
    addTokens(stateFinal, labId, response.usage);
    saveState(stateFinal);

    console.log(`Done: ${labId}`);
  } catch (err) {
    const stateError = loadState();
    const labError = stateError.labs.find(l => l.id === labId);
    labError.status = 'error';
    labError.error = err.message;
    saveState(stateError);
    console.error(`Error generating ${labId}:`, err.message);
  }
}

const TRACKS = ['iot', 'ai', 'aiot'];
const queueRunning = { iot: false, ai: false, aiot: false };
const currentAbortController = { iot: null, ai: null, aiot: null };

const translateQueue = []; // { labId, lang }
let translateRunning = false;

async function runQueue(track) {
  if (queueRunning[track]) return;
  queueRunning[track] = true;

  while (true) {
    const state = loadState();
    if (state.config.queuePaused[track]) {
      queueRunning[track] = false;
      console.log(`Queue paused: ${track}`);
      return;
    }

    const next = state.labs.find(l =>
      l.track === track && (l.status === 'pending' || l.status === 'regenerating')
    );
    if (!next) {
      queueRunning[track] = false;
      console.log(`Queue complete: ${track}`);
      return;
    }

    currentAbortController[track] = new AbortController();
    const feedback = next.status === 'regenerating' ? next.feedback : null;
    await generateLab(next.id, feedback, currentAbortController[track].signal);
    currentAbortController[track] = null;
  }
}

async function translateLab(labId, lang) {
  const state = loadState();
  const lab = state.labs.find(l => l.id === labId);
  if (!lab || !lab.method || !lab.practice) return;

  if (!lab.translations) {
    lab.translations = {
      ru: { status: 'idle', method: null, practice: null },
      en: { status: 'idle', method: null, practice: null },
    };
  }
  lab.translations[lang].status = 'generating';
  saveState(state);
  console.log(`Translating: ${labId} → ${lang}`);

  try {
    const systemPrompt = loadPrompt('translate-system.md');
    const langName = lang === 'ru' ? 'Russian' : 'English';
    const userMsg = `Target language: ${langName}\n\n<METHOD>\n${lab.method}\n</METHOD>\n<PRACTICE>\n${lab.practice}\n</PRACTICE>`;

    const response = await callOpenAI(systemPrompt, userMsg, new AbortController().signal);
    const content = response.choices[0].message.content;

    const methodMatch   = content.match(/<METHOD>([\s\S]*?)<\/METHOD>/);
    const practiceMatch = content.match(/<PRACTICE>([\s\S]*?)<\/PRACTICE>/);
    if (!methodMatch || !practiceMatch) {
      throw new Error(`Translation produced no METHOD/PRACTICE blocks. Raw: ${content.substring(0, 200)}`);
    }

    const dir = path.join(__dirname, 'output', lang, lab.track, String(lab.class));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${lab.id}-method.md`),   methodMatch[1].trim());
    fs.writeFileSync(path.join(dir, `${lab.id}-practice.md`), practiceMatch[1].trim());

    const stateFinal = loadState();
    const labFinal = stateFinal.labs.find(l => l.id === labId);
    if (!labFinal.translations) labFinal.translations = { ru: { status: 'idle', method: null, practice: null }, en: { status: 'idle', method: null, practice: null } };
    labFinal.translations[lang] = { status: 'done', method: methodMatch[1].trim(), practice: practiceMatch[1].trim() };
    addTokens(stateFinal, labId, response.usage);
    saveState(stateFinal);
    console.log(`Translated: ${labId} → ${lang}`);
  } catch (err) {
    const stateErr = loadState();
    const labErr = stateErr.labs.find(l => l.id === labId);
    if (!labErr.translations) labErr.translations = { ru: { status: 'idle', method: null, practice: null }, en: { status: 'idle', method: null, practice: null } };
    labErr.translations[lang].status = 'error';
    saveState(stateErr);
    console.error(`Translation error ${labId} ${lang}:`, err.message);
  }
}

async function runTranslateQueue() {
  if (translateRunning) return;
  translateRunning = true;
  while (translateQueue.length > 0) {
    const { labId, lang } = translateQueue.shift();
    await translateLab(labId, lang);
  }
  translateRunning = false;
}

// GET /api/stats — quick stats for header polling
app.get('/api/stats', (req, res) => {
  const state = loadState();
  const labs = state.labs;
  const translating = labs.filter(l =>
    l.translations && (l.translations.ru.status === 'generating' || l.translations.en.status === 'generating')
  ).length;
  const translated = labs.filter(l =>
    l.translations && l.translations.ru.status === 'done' && l.translations.en.status === 'done'
  ).length;
  res.json({
    total:      labs.length,
    generated:  labs.filter(l => ['review','approved','regenerating','error'].includes(l.status)).length,
    review:     labs.filter(l => l.status === 'review').length,
    approved:   labs.filter(l => l.status === 'approved').length,
    error:      labs.filter(l => l.status === 'error').length,
    costUsd:    state.config.costUsd,
    tokensUsed: state.config.tokensUsed,
    queueRunning,
    queuePaused: state.config.queuePaused,
    translating,
    translated,
  });
});

// GET /api/labs — list all labs (no content, just metadata + translation status)
app.get('/api/labs', (req, res) => {
  const state = loadState();
  res.json(state.labs.map(l => ({
    id: l.id, track: l.track, class: l.class,
    labNumber: l.labNumber, title: l.title, topic: l.topic,
    status: l.status, error: l.error,
    tokens: l.tokens,
    translations: l.translations
      ? { ru: { status: l.translations.ru.status }, en: { status: l.translations.en.status } }
      : { ru: { status: 'idle' }, en: { status: 'idle' } },
  })));
});

// GET /api/labs/:id — single lab with full content
app.get('/api/labs/:id', (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  res.json(lab);
});

// POST /api/queue/start — start queue for a track { track: 'iot'|'ai' }
app.post('/api/queue/start', (req, res) => {
  const { track } = req.body;
  if (!track || !TRACKS.includes(track)) return res.status(400).json({ error: `track required: ${TRACKS.join('|')}` });
  const state = loadState();
  state.config.queuePaused[track] = false;
  saveState(state);
  runQueue(track);
  res.json({ ok: true });
});

// POST /api/queue/pause — stop queue for a track { track: 'iot'|'ai' }
app.post('/api/queue/pause', (req, res) => {
  const { track } = req.body;
  if (!track || !TRACKS.includes(track)) return res.status(400).json({ error: `track required: ${TRACKS.join('|')}` });
  const state = loadState();
  state.config.queuePaused[track] = true;
  state.labs.forEach(lab => {
    if (lab.track === track && lab.status === 'generating') lab.status = 'pending';
  });
  saveState(state);
  if (currentAbortController[track]) currentAbortController[track].abort();
  res.json({ ok: true });
});

// POST /api/labs/:id/generate — generate a single lab immediately, bypassing queue
app.post('/api/labs/:id/generate', async (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  if (lab.status === 'generating') return res.status(409).json({ error: 'Already generating' });

  res.json({ ok: true });
  // Run generation in background — client polls /api/labs/:id for status
  const ac = new AbortController();
  await generateLab(lab.id, lab.feedback || null, ac.signal);
});

// POST /api/labs/batch-approve-review — approve all labs with status 'review'
app.post('/api/labs/batch-approve-review', (req, res) => {
  const state = loadState();
  const toApprove = state.labs.filter(l => l.status === 'review' && l.method && l.practice);

  for (const lab of toApprove) {
    const dir = path.join(__dirname, 'output', 'kk', lab.track, String(lab.class));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${lab.id}-method.md`),   lab.method);
    fs.writeFileSync(path.join(dir, `${lab.id}-practice.md`), lab.practice);

    lab.status = 'approved';
    lab.translations = {
      ru: { status: 'idle', method: null, practice: null },
      en: { status: 'idle', method: null, practice: null },
    };
    translateQueue.push({ labId: lab.id, lang: 'ru' });
    translateQueue.push({ labId: lab.id, lang: 'en' });
  }

  saveState(state);
  runTranslateQueue();
  res.json({ ok: true, count: toApprove.length });
});

// POST /api/labs/:id/approve — approve lab, save KK files, enqueue RU+EN translation
app.post('/api/labs/:id/approve', (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  if (!lab.method || !lab.practice) return res.status(400).json({ error: 'Lab not generated yet' });

  const dir = path.join(__dirname, 'output', 'kk', lab.track, String(lab.class));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${lab.id}-method.md`),   lab.method);
  fs.writeFileSync(path.join(dir, `${lab.id}-practice.md`), lab.practice);

  lab.status = 'approved';
  lab.translations = {
    ru: { status: 'idle', method: null, practice: null },
    en: { status: 'idle', method: null, practice: null },
  };
  saveState(state);

  translateQueue.push({ labId: lab.id, lang: 'ru' });
  translateQueue.push({ labId: lab.id, lang: 'en' });
  runTranslateQueue();

  res.json({ ok: true });
});

// POST /api/labs/:id/regenerate — queue regen with feedback
app.post('/api/labs/:id/regenerate', (req, res) => {
  const { tags, comment } = req.body;
  if (!comment || !comment.trim()) return res.status(400).json({ error: 'Comment is required' });

  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });

  lab.status = 'regenerating';
  lab.feedback = { tags: tags || [], comment: comment.trim() };
  lab.method = null;
  lab.practice = null;
  state.config.queuePaused[lab.track] = false;
  saveState(state);

  runQueue(lab.track);
  res.json({ ok: true });
});

// POST /api/labs/:id/reset — clear content and set to pending
app.post('/api/labs/:id/reset', (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });

  lab.status = 'pending';
  lab.method = null;
  lab.practice = null;
  lab.feedback = null;
  lab.error = null;
  saveState(state);

  res.json({ ok: true });
});

// POST /api/labs/batch-reset — clear multiple labs
app.post('/api/labs/batch-reset', (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'IDs array required' });

  const state = loadState();
  let count = 0;
  state.labs.forEach(lab => {
    if (ids.includes(lab.id)) {
      lab.status = 'pending';
      lab.method = null;
      lab.practice = null;
      lab.feedback = null;
      lab.error = null;
      count++;
    }
  });
  saveState(state);
  res.json({ ok: true, count });
});

// POST /api/labs/:id/review — AI review as a teacher
app.post('/api/labs/:id/review', async (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  if (!lab.method || !lab.practice) return res.status(400).json({ error: 'Lab not generated yet' });

  try {
    const reviewFile = (lab.track === 'ai' || lab.track === 'aiot') ? 'ai-review-system.md' : 'review-system.md';
    const systemPrompt = loadPrompt(reviewFile);
    const userMsg = `Трек: ${lab.track}, Сынып: ${lab.class}, Тақырып: ${lab.topic}\n\n--- METHOD.MD ---\n${lab.method}\n\n--- PRACTICE.MD ---\n${lab.practice}`;

    const text = await callReview(systemPrompt, userMsg);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    const review = JSON.parse(jsonMatch[0]);
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/review/batch — review all generated labs for a track (SSE stream)
app.post('/api/review/batch', async (req, res) => {
  const { track } = req.body;
  if (!track || !TRACKS.includes(track)) return res.status(400).json({ error: `track required: ${TRACKS.join('|')}` });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  req.socket.setTimeout(0);
  req.socket.setKeepAlive(true);
  res.flushHeaders();

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  const state = loadState();
  const labs = state.labs.filter(l => l.track === track && l.method && l.practice);
  const reviewFile = (track === 'ai' || track === 'aiot') ? 'ai-review-system.md' : 'review-system.md';
  const systemPrompt = loadPrompt(reviewFile);

  send({ type: 'start', total: labs.length });

  for (const lab of labs) {
    if (res.destroyed) break;
    try {
      const userMsg = `Трек: ${lab.track}, Сынып: ${lab.class}, Тақырып: ${lab.topic}\n\n--- METHOD.MD ---\n${lab.method}\n\n--- PRACTICE.MD ---\n${lab.practice}`;
      const text = await callReview(systemPrompt, userMsg);
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response: ' + text.substring(0, 100));
      const review = JSON.parse(jsonMatch[0]);
      send({ type: 'result', id: lab.id, title: lab.title, review });
    } catch (err) {
      console.error(`Review error for ${lab.id}:`, err.message);
      send({ type: 'result', id: lab.id, title: lab.title, review: { error: err.message } });
    }
  }

  send({ type: 'done' });
  res.end();
});

// POST /api/export-md — save all generated content as .md files to output/
app.post('/api/export-md', (req, res) => {
  const state = loadState();
  const outputDir = path.join(__dirname, 'output');
  let count = 0;

  for (const lab of state.labs) {
    if (!lab.method || !lab.practice) continue;

    // KK
    const kkDir = path.join(outputDir, 'kk', lab.track, String(lab.class));
    fs.mkdirSync(kkDir, { recursive: true });
    fs.writeFileSync(path.join(kkDir, `${lab.id}-method.md`),   lab.method);
    fs.writeFileSync(path.join(kkDir, `${lab.id}-practice.md`), lab.practice);

    // RU
    if (lab.translations && lab.translations.ru && lab.translations.ru.method) {
      const ruDir = path.join(outputDir, 'ru', lab.track, String(lab.class));
      fs.mkdirSync(ruDir, { recursive: true });
      fs.writeFileSync(path.join(ruDir, `${lab.id}-method.md`),   lab.translations.ru.method);
      fs.writeFileSync(path.join(ruDir, `${lab.id}-practice.md`), lab.translations.ru.practice);
    }

    // EN
    if (lab.translations && lab.translations.en && lab.translations.en.method) {
      const enDir = path.join(outputDir, 'en', lab.track, String(lab.class));
      fs.mkdirSync(enDir, { recursive: true });
      fs.writeFileSync(path.join(enDir, `${lab.id}-method.md`),   lab.translations.en.method);
      fs.writeFileSync(path.join(enDir, `${lab.id}-practice.md`), lab.translations.en.practice);
    }

    count++;
  }

  res.json({ ok: true, count });
});

// GET /api/export — download ZIP of all approved files
app.get('/api/export', (req, res) => {
  const archiver = require('archiver');
  const archive = archiver('zip');
  res.attachment('labs-approved.zip');
  archive.pipe(res);
  archive.directory(path.join(__dirname, 'output'), 'labs');
  archive.finalize();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  // Reset labs stuck in 'generating' from a previous crashed/killed session
  const startupState = loadState();
  const stuck = startupState.labs.filter(l => l.status === 'generating');
  if (stuck.length > 0) {
    stuck.forEach(l => { l.status = 'pending'; });
    saveState(startupState);
    console.log(`Startup: reset ${stuck.length} stuck lab(s) to pending: ${stuck.map(l => l.id).join(', ')}`);
  }
  console.log(`Lab Generator running at http://localhost:${PORT}`);
});
