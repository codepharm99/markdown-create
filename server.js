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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Lab Generator running at http://localhost:${PORT}`));
