# Lab Generator — Design Spec
**Date:** 2026-03-31  
**Project:** `/Users/sonypharm/developer/local-tools/markdown-create`  
**Goal:** Generate 60 lab markdown files (30 IoT + 30 AI) for grades 9, 10, 11 in Kazakh language, with a web dashboard for monitoring and quality review.

---

## Context

The RoqedAssistant Labs module (`feat/labs-rebase` branch) needs 60 lab works seeded into the database. Each lab has two Markdown documents:
- `method.md` — teacher methodology guide (objectives, key concepts, lesson plan, tips)
- `practice.md` — student practice instructions (steps, Wokwi links for IoT, code exercises for AI)

Reference format is defined in `main/database/seeders/LabsSeeder.php`. Content must match that style and structure. Language: **Kazakh only**.

---

## What We're Building

A **Node.js web application** running 24/7 on a home PC that:
1. Generates all 120 Markdown files via OpenAI API (gpt-5.4 or gpt-5.4-mini)
2. Lets the user monitor progress and review quality in a browser
3. Supports regeneration with structured feedback (tags + required comment)
4. Saves approved files to `output/` directory

---

## Three Components

### 1. AI Prompt Templates

Two system prompts parameterized by: `track`, `class`, `topic`, `lab_title`, `lab_number`.

**`prompts/method-system.md`** — generates methodology guide:
- Structure mirrors seeder: Learning Objective, Key Concepts (with bold terms + definitions), Lesson Plan (numbered, timed), Tips for Teachers
- Style: concise, professional, educational
- Length: ~400-600 words in Kazakh

**`prompts/practice-system.md`** — generates student practice:
- IoT labs: always includes Wokwi simulator link/instructions, step-by-step wiring, Arduino code blocks
- AI labs: includes tool links (Teachable Machine, TF Playground, Colab, etc.), numbered steps, expected outcomes
- Length: ~400-600 words in Kazakh

When regenerating, the prompt includes: original content + user's tags + user's comment as additional context.

### 2. Node.js Server (`server.js`)

**Tech:** Express.js + OpenAI SDK (`openai` npm package)

**State management:** `data/labs.json` — persists all lab metadata and content. Server reads this on startup, so restarts don't lose progress.

**Generation queue:**
- Processes labs sequentially (one at a time) to avoid rate limits
- Generates method.md first, then practice.md for each lab
- Auto-retry on API errors (3 attempts, exponential backoff)
- Pause/resume endpoint

**API endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/labs` | List all labs with status |
| GET | `/api/labs/:id` | Get single lab with full content |
| POST | `/api/queue/start` | Start generation queue |
| POST | `/api/queue/pause` | Pause queue |
| POST | `/api/labs/:id/approve` | Approve lab → save to output/ |
| POST | `/api/labs/:id/regenerate` | Queue lab for regen with feedback |
| GET | `/api/stats` | Progress stats (counts + token spend) |

**Token tracking:** every OpenAI response includes `usage.prompt_tokens` and `usage.completion_tokens`. Server accumulates these and calculates cost in real-time based on selected model pricing.

### 3. Web Dashboard (`public/index.html`)

Single HTML file, vanilla JS, no build step needed.

**Layout: List + Preview (two-panel)**

```
┌─────────────────────────────────────────────────────┐
│ HEADER: 12/60 сгенерировано │ 3 на ревью │ 9 одобр. │ $1.24 │ ████░░ 20% │
├──────────────────┬──────────────────────────────────┤
│ СПИСОК ЛАБ       │ ПРЕВЬЮ                           │
│                  │                                  │
│ Фильтр: All IoT AI│ IoT 9кл: LED Blink              │
│ [9кл][10кл][11кл]│                                  │
│                  │ [method.md] [practice.md] ← табы │
│ ✓ IoT 9: LED     │                                  │
│ ⟳ AI 9: Neural   │ Отрендеренный Markdown           │
│ ○ IoT 9: Temp    │ ...                              │
│ ○ AI 10: Regr    │                                  │
│ ...              │ [✓ Одобрить] [↺ Регенерировать] │
└──────────────────┴──────────────────────────────────┘
```

**Lab status icons:**
- `○` pending — ещё не сгенерирована
- `⟳` generating — в процессе
- `👁` review — готова, ждёт ревью
- `✓` approved — одобрена
- `↺` regenerating — на перегенерации

**Regeneration panel** (appears inline in preview panel):
- 6 quick tags (multi-select): 📏 Слишком короткий, 🇰🇿 Плохой казахский, ❌ Не по теме, 🔧 Нет Wokwi, 📚 Мало теории, 🎯 Не для класса
- Required comment textarea (button disabled until text entered)
- Cancel + Regenerate buttons

**Markdown rendering:** `marked.js` CDN — renders method/practice as readable HTML, not raw text.

**Polling:** frontend fetches `/api/stats` and `/api/labs` every 2 seconds while queue is active.

---

## File Structure

```
markdown-create/
├── server.js                          # Express server + OpenAI calls + queue
├── package.json
├── .env                               # OPENAI_API_KEY, MODEL=gpt-5.4-mini
├── prompts/
│   ├── method-system.md               # System prompt for method.md generation
│   └── practice-system.md            # System prompt for practice.md generation
├── data/
│   └── labs.json                      # State: all 60 labs, status, content, tokens
├── output/                            # Approved markdown files
│   ├── iot/
│   │   ├── 9/lab-01-led-method.md
│   │   ├── 9/lab-01-led-practice.md
│   │   └── ...
│   └── ai/
│       ├── 9/lab-01-neural-method.md
│       └── ...
├── public/
│   └── index.html                     # Single-page dashboard
└── docs/superpowers/specs/
    └── 2026-03-31-lab-generator-design.md
```

---

## Lab Distribution (60 total)

| Track | Class 9 | Class 10 | Class 11 | Total |
|-------|---------|----------|----------|-------|
| IoT   | 10 labs | 10 labs  | 10 labs  | 30    |
| AI/ML | 10 labs | 10 labs  | 10 labs  | 30    |
| **Total** | 20 | 20 | 20 | **60** |

Topics to be provided by user (curriculum plan). The `data/labs.json` will be pre-populated with topic list before generation starts.

---

## Cost Estimate

| Model | Input price | Output price | Est. total |
|-------|------------|-------------|------------|
| gpt-5.4 | $2.50/1M | $15/1M | ~$6 |
| gpt-5.4-mini | $0.75/1M | $4.50/1M | ~$2 |

Estimate: 120 files × 500 tokens input + 3000 tokens output = ~420k output tokens. Add ~15% for regenerations.

**Default model:** `gpt-5.4-mini` (configurable via `.env`).

---

## Additional Features

- **Pause/Resume** — stop generation mid-queue, resume from same position
- **Export ZIP** — download all approved files as a single archive
- **State persistence** — closing/restarting server resumes from last position
- **Error display** — if OpenAI call fails after 3 retries, lab marked as `error` with message shown in UI
- **Cost tracker** — running total in header, per-lab token count in detail view

---

## Out of Scope

- Authentication (local tool, home PC only)
- Database (files only)
- Russian/English translations (Kazakh only per requirements)
- Manual editing of markdown in browser
