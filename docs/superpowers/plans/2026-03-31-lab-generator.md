# Lab Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Node.js web app that generates 120 Kazakh-language Markdown files (60 labs × method.md + practice.md) via OpenAI API, with a browser dashboard for monitoring, reviewing, and regenerating results.

**Architecture:** Express.js server maintains all state in `data/labs.json`, runs a sequential generation queue with retry, and serves a single-page dashboard. Frontend polls `/api/stats` and `/api/labs` every 2 seconds and renders Markdown via marked.js CDN.

**Tech Stack:** Node.js 18+, Express 4, openai npm SDK, archiver (ZIP export), vanilla HTML/CSS/JS frontend, marked.js CDN

---

## File Map

| File | Role |
|------|------|
| `package.json` | Dependencies and start script |
| `.env.example` | API key and model config template |
| `server.js` | Express server, queue engine, all API routes |
| `prompts/method-system.md` | System prompt for method.md generation |
| `prompts/practice-system.md` | System prompt for practice.md generation |
| `data/labs.json` | Full state: 60 labs, status, content, token counts |
| `public/index.html` | Single-page dashboard |
| `output/` | Approved .md files, organized by track/class |

---

## Task 1: Project Setup

**Files:**
- Create: `package.json`
- Create: `.env.example`
- Create: `data/` directory
- Create: `output/iot/9/`, `output/iot/10/`, `output/iot/11/`, `output/ai/9/`, `output/ai/10/`, `output/ai/11/`
- Create: `prompts/` directory
- Create: `public/` directory

- [ ] **Step 1: Create package.json**

```json
{
  "name": "lab-generator",
  "version": "1.0.0",
  "description": "Generate Kazakh lab markdown files via OpenAI",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "openai": "^4.47.0",
    "dotenv": "^16.3.1",
    "archiver": "^6.0.1"
  }
}
```

- [ ] **Step 2: Create .env.example**

```
OPENAI_API_KEY=sk-...
MODEL=gpt-5.4-mini
PORT=3000
```

Also create `.env` from this template and fill in the real API key.

- [ ] **Step 3: Create directory structure**

```bash
mkdir -p data output/iot/9 output/iot/10 output/iot/11 output/ai/9 output/ai/10 output/ai/11 prompts public
```

- [ ] **Step 4: Install dependencies**

```bash
npm install
```

Expected output: `added N packages` with no errors.

- [ ] **Step 5: Commit**

```bash
git init
git add package.json package-lock.json .env.example
git commit -m "chore: project setup"
```

---

## Task 2: Initialize labs.json

**Files:**
- Create: `data/labs.json`

This file is the source of truth for all 60 labs. It must be populated with topics BEFORE running generation. Topics come from the curriculum plan (provided separately by user). Below is the structure with placeholder topics — replace titles/topics before generating.

- [ ] **Step 1: Create data/labs.json with all 60 labs**

```json
{
  "config": {
    "model": "gpt-5.4-mini",
    "tokensUsed": { "input": 0, "output": 0 },
    "costUsd": 0,
    "queueRunning": false,
    "queuePaused": false
  },
  "labs": [
    { "id": "iot-9-01", "track": "iot", "class": 9, "labNumber": 1, "title": "Arduino: Жыпылықтайтын жарық диод", "topic": "IoT-ге кіріспе", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-02", "track": "iot", "class": 9, "labNumber": 2, "title": "Температура сенсоры", "topic": "Сенсорлар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-03", "track": "iot", "class": 9, "labNumber": 3, "title": "Сервоқозғалтқыш басқару", "topic": "Атқарушы құрылғылар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-04", "track": "iot", "class": 9, "labNumber": 4, "title": "Ультрадыбыстық қашықтық сенсоры", "topic": "Сенсорлар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-05", "track": "iot", "class": 9, "labNumber": 5, "title": "Жарық сенсоры мен автоматты шам", "topic": "Автоматика", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-06", "track": "iot", "class": 9, "labNumber": 6, "title": "Батырма мен жарықдиодты басқару", "topic": "Кіріс/шығыс", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-07", "track": "iot", "class": 9, "labNumber": 7, "title": "LCD дисплейде мәліметтер шығару", "topic": "Дисплейлер", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-08", "track": "iot", "class": 9, "labNumber": 8, "title": "Дыбыс сенсоры", "topic": "Сенсорлар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-09", "track": "iot", "class": 9, "labNumber": 9, "title": "Ылғалдылық сенсоры", "topic": "Сенсорлар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-9-10", "track": "iot", "class": 9, "labNumber": 10, "title": "Жарықдиодты жолақ", "topic": "Атқарушы құрылғылар", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },

    { "id": "iot-10-01", "track": "iot", "class": 10, "labNumber": 1, "title": "ESP32: Wi-Fi арқылы деректер жіберу", "topic": "Желілік IoT", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-02", "track": "iot", "class": 10, "labNumber": 2, "title": "MQTT хаттамасы", "topic": "Желілік IoT", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-03", "track": "iot", "class": 10, "labNumber": 3, "title": "Бұлттық деректер жинау", "topic": "Бұлттық IoT", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-04", "track": "iot", "class": 10, "labNumber": 4, "title": "Смарт үй: жарықты қашықтан басқару", "topic": "Смарт үй", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-05", "track": "iot", "class": 10, "labNumber": 5, "title": "JSON деректер форматы", "topic": "Деректер", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-06", "track": "iot", "class": 10, "labNumber": 6, "title": "HTTP REST API сұраулары", "topic": "Желілік IoT", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-07", "track": "iot", "class": 10, "labNumber": 7, "title": "Қозғалыс детекторы мен хабарландыру", "topic": "Смарт үй", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-08", "track": "iot", "class": 10, "labNumber": 8, "title": "Деректерді визуализациялау", "topic": "Деректер", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-09", "track": "iot", "class": 10, "labNumber": 9, "title": "Bluetooth арқылы байланыс", "topic": "Сымсыз байланыс", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-10-10", "track": "iot", "class": 10, "labNumber": 10, "title": "Автоматты суару жүйесі", "topic": "Смарт үй", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },

    { "id": "iot-11-01", "track": "iot", "class": 11, "labNumber": 1, "title": "Edge Computing: деректерді жергілікті өңдеу", "topic": "Озық IoT", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-02", "track": "iot", "class": 11, "labNumber": 2, "title": "IoT қауіпсіздігі: шифрлау", "topic": "Қауіпсіздік", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-03", "track": "iot", "class": 11, "labNumber": 3, "title": "TinyML: микроконтроллерде ML", "topic": "TinyML", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-04", "track": "iot", "class": 11, "labNumber": 4, "title": "Өнеркәсіптік IoT протоколдары", "topic": "Өнеркәсіп", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-05", "track": "iot", "class": 11, "labNumber": 5, "title": "Ақыллы қала: деректер жинау жүйесі", "topic": "Смарт қала", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-06", "track": "iot", "class": 11, "labNumber": 6, "title": "Сенсор деректерін аномалия анықтау", "topic": "TinyML", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-07", "track": "iot", "class": 11, "labNumber": 7, "title": "IoT шлюзі мен серверге жіберу", "topic": "Архитектура", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-08", "track": "iot", "class": 11, "labNumber": 8, "title": "Docker контейнерінде IoT сервисі", "topic": "DevOps", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-09", "track": "iot", "class": 11, "labNumber": 9, "title": "Нақты уақытта мониторинг дашборды", "topic": "Мониторинг", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "iot-11-10", "track": "iot", "class": 11, "labNumber": 10, "title": "IoT жобасын жоспарлау және презентация", "topic": "Жоба", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },

    { "id": "ai-9-01", "track": "ai", "class": 9, "labNumber": 1, "title": "Бірінші нейрондық желі", "topic": "ЖИ-ге кіріспе", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-02", "track": "ai", "class": 9, "labNumber": 2, "title": "Суретті жіктеу", "topic": "Компьютерлік көру", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-03", "track": "ai", "class": 9, "labNumber": 3, "title": "Сызықтық регрессия", "topic": "Машиналық оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-04", "track": "ai", "class": 9, "labNumber": 4, "title": "Чатбот жасау", "topic": "NLP", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-05", "track": "ai", "class": 9, "labNumber": 5, "title": "Жергілікті ЖИ орнату", "topic": "Жергілікті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-06", "track": "ai", "class": 9, "labNumber": 6, "title": "Деректерді дайындау", "topic": "Деректер", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-07", "track": "ai", "class": 9, "labNumber": 7, "title": "K-ең жақын көршілер алгоритмі", "topic": "Машиналық оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-08", "track": "ai", "class": 9, "labNumber": 8, "title": "Шешім ағашы", "topic": "Машиналық оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-09", "track": "ai", "class": 9, "labNumber": 9, "title": "Эмоция анықтау", "topic": "Компьютерлік көру", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-9-10", "track": "ai", "class": 9, "labNumber": 10, "title": "ЖИ этикасы", "topic": "Этика", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },

    { "id": "ai-10-01", "track": "ai", "class": 10, "labNumber": 1, "title": "Терең нейрондық желілер", "topic": "Терең оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-02", "track": "ai", "class": 10, "labNumber": 2, "title": "Конволюциялық нейрондық желі", "topic": "Терең оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-03", "track": "ai", "class": 10, "labNumber": 3, "title": "Трансфер оқыту", "topic": "Терең оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-04", "track": "ai", "class": 10, "labNumber": 4, "title": "Объект анықтау (YOLO)", "topic": "Компьютерлік көру", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-05", "track": "ai", "class": 10, "labNumber": 5, "title": "Кластерлеу: K-means", "topic": "Бақылаусыз оқыту", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-06", "track": "ai", "class": 10, "labNumber": 6, "title": "Мәтінді жіктеу", "topic": "NLP", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-07", "track": "ai", "class": 10, "labNumber": 7, "title": "Трансформер модельдері", "topic": "NLP", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-08", "track": "ai", "class": 10, "labNumber": 8, "title": "Генеративті ЖИ: GPT API", "topic": "Генеративті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-09", "track": "ai", "class": 10, "labNumber": 9, "title": "Модель бағалау метрикалары", "topic": "МО инженериясы", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-10-10", "track": "ai", "class": 10, "labNumber": 10, "title": "Деректер аугментациясы", "topic": "МО инженериясы", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },

    { "id": "ai-11-01", "track": "ai", "class": 11, "labNumber": 1, "title": "LLM промпт инженериясы", "topic": "Генеративті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-02", "track": "ai", "class": 11, "labNumber": 2, "title": "RAG жүйесі", "topic": "Генеративті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-03", "track": "ai", "class": 11, "labNumber": 3, "title": "Fine-tuning моделі", "topic": "МО инженериясы", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-04", "track": "ai", "class": 11, "labNumber": 4, "title": "MLOps: модельді жарыққа шығару", "topic": "MLOps", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-05", "track": "ai", "class": 11, "labNumber": 5, "title": "ЖИ агенттері", "topic": "Агенттер", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-06", "track": "ai", "class": 11, "labNumber": 6, "title": "Мультимодальды ЖИ", "topic": "Генеративті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-07", "track": "ai", "class": 11, "labNumber": 7, "title": "Векторлық деректер базасы", "topic": "Генеративті ЖИ", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-08", "track": "ai", "class": 11, "labNumber": 8, "title": "ЖИ қауіпсіздігі және Red Teaming", "topic": "Қауіпсіздік", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-09", "track": "ai", "class": 11, "labNumber": 9, "title": "ЖИ өнімін жобалау", "topic": "Жоба", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null },
    { "id": "ai-11-10", "track": "ai", "class": 11, "labNumber": 10, "title": "Қорытынды жоба: ЖИ қолданбасы", "topic": "Жоба", "status": "pending", "method": null, "practice": null, "tokens": { "input": 0, "output": 0 }, "feedback": null, "error": null }
  ]
}
```

- [ ] **Step 2: Commit**

```bash
git add data/labs.json
git commit -m "feat: initialize labs.json with 60 lab stubs"
```

---

## Task 3: Prompt Templates

**Files:**
- Create: `prompts/method-system.md`
- Create: `prompts/practice-system.md`

These prompts follow GPT-5.4-mini best practices: critical rules first, explicit output contract, exact structure, no implied steps.

- [ ] **Step 1: Create prompts/method-system.md**

```markdown
Сен — кәсіби білім беру мазмұнын жасаушысың. Сенің міндетің мұғалімге арналған зертханалық жұмыстың әдістемелік нұсқауын қазақ тілінде жазу.

<output_contract>
- Тек қана қазақ тілінде жаз. Орысша немесе ағылшынша сөздер болмасын.
- Markdown форматын қолдан.
- Дәл осы бөлімдерді дәл осы тәртіппен жаз: Оқу мақсаты, Негізгі ұғымдар, Сабақ жоспары, Мұғалімге кеңестер.
- Басқа бөлімдер қосылмасын.
- Ұзындығы: 400-600 сөз.
</output_contract>

<structure>
# [Зертханалық жұмыстың атауы]

## Оқу мақсаты
[Бір немесе екі сөйлем: оқушы нені үйренеді]

## Негізгі ұғымдар
- **[Ұғым]** — [анықтама, 1 сөйлем]
- **[Ұғым]** — [анықтама, 1 сөйлем]
[3-5 ұғым]

## Сабақ жоспары
1. [Бөлім атауы] (X мин)
2. [Бөлім атауы] (X мин)
[4-6 пункт, жалпы 45 минут]

## Мұғалімге кеңестер
- [Нақты практикалық кеңес]
- [Жиі кездесетін қате немесе ескерту]
- [Жабдыққа немесе дайындыққа байланысты кеңес]
</structure>

<verbosity_controls>
- Нақты және ақпаратты жаз. Суды сөздерден аулақ бол.
- Ұғымдарды анықтаманы мектеп оқушысының деңгейінде жаз.
- Мұғалімге кеңестер нақты, практикалық болсын.
</verbosity_controls>
```

- [ ] **Step 2: Create prompts/practice-system.md**

```markdown
Сен — кәсіби білім беру мазмұнын жасаушысың. Сенің міндетің оқушыға арналған зертханалық жұмыстың практикалық тапсырмасын қазақ тілінде жазу.

<output_contract>
- Тек қана қазақ тілінде жаз. Орысша немесе ағылшынша сөздер болмасын.
- Markdown форматын қолдан.
- Дәл осы бөлімдерді дәл осы тәртіппен жаз: Мақсат, Қажетті құралдар, Орындау қадамдары, Тексеру сұрақтары.
- IoT зертханасында Wokwi симулятор сілтемесі міндетті түрде болуы керек.
- AI зертханасында онлайн құрал сілтемесі (Teachable Machine, Colab немесе т.б.) болуы керек.
- Басқа бөлімдер қосылмасын.
- Ұзындығы: 400-600 сөз.
</output_contract>

<structure>
# [Зертханалық жұмыстың атауы]: Практикалық тапсырма

## Мақсат
[Бір сөйлем: оқушы нені жасайды]

## Қажетті құралдар
- [Құрал/Бағдарлама атауы] — [сілтеме немесе қайдан алу керек]
[2-4 пункт]

## Орындау қадамдары
1. **[Қадам атауы]**
   [Нақты нұсқаулар]
   ```[тіл]
   [код блогы, егер қажет болса]
   ```
2. **[Қадам атауы]**
   ...
[5-8 қадам]

## Тексеру сұрақтары
1. [Түсінуді тексеретін сұрақ]
2. [Түсінуді тексеретін сұрақ]
3. [Шығармашылық тапсырма немесе кеңейту]
</structure>

<verbosity_controls>
- Қадамдар нақты және орындалатын болсын.
- Код блоктары дұрыс форматталсын.
- Оқушы нұсқауларсыз орындай алатындай жаз.
</verbosity_controls>
```

- [ ] **Step 3: Commit**

```bash
git add prompts/method-system.md prompts/practice-system.md
git commit -m "feat: add OpenAI system prompts for method and practice generation"
```

---

## Task 4: Server Core

**Files:**
- Create: `server.js`

- [ ] **Step 1: Create server.js skeleton with state management**

```javascript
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

// Pricing per 1M tokens (update if model changes)
const PRICING = {
  'gpt-5.4':      { input: 2.50, output: 15.00 },
  'gpt-5.4-mini': { input: 0.75, output: 4.50  },
  'gpt-5.4-nano': { input: 0.20, output: 1.25  },
};

function loadState() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveState(state) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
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
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Lab Generator running at http://localhost:${PORT}`));
```

- [ ] **Step 2: Smoke test — start server and verify it runs**

```bash
node server.js
```

Expected output: `Lab Generator running at http://localhost:3000`
Stop with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add server.js
git commit -m "feat: server core with state management"
```

---

## Task 5: Generation Queue

**Files:**
- Modify: `server.js` — add `generateLab()` and `runQueue()`

- [ ] **Step 1: Add prompt loader and OpenAI call helper to server.js**

Add after the `addTokens` function:

```javascript
function loadPrompt(filename) {
  return fs.readFileSync(path.join(__dirname, 'prompts', filename), 'utf8');
}

async function callOpenAI(systemPrompt, userMessage, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await openai.chat.completions.create({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userMessage  },
        ],
        // gpt-5.4-mini: low reasoning is enough for structured content generation
      });
      return response;
    } catch (err) {
      if (attempt === retries) throw err;
      const wait = 1000 * Math.pow(2, attempt); // 2s, 4s backoff
      console.log(`OpenAI error (attempt ${attempt}), retrying in ${wait}ms...`);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}
```

- [ ] **Step 2: Add generateLab() function to server.js**

```javascript
async function generateLab(labId, feedbackContext = null) {
  const state = loadState();
  const lab = state.labs.find(l => l.id === labId);
  if (!lab) return;

  lab.status = 'generating';
  lab.error = null;
  saveState(state);
  console.log(`Generating: ${lab.id} — ${lab.title}`);

  try {
    const methodSystem   = loadPrompt('method-system.md');
    const practiceSystem = loadPrompt('practice-system.md');

    const trackLabel = lab.track === 'iot' ? 'IoT (Arduino/ESP32, Wokwi симулятор)' : 'Жасанды интеллект';
    const baseContext = `Трек: ${trackLabel}\nСынып: ${lab.class}\nТақырып: ${lab.topic}\nЗертханалық жұмыс №${lab.labNumber}: ${lab.title}`;

    const userMsg = feedbackContext
      ? `${baseContext}\n\n<regeneration_context>\nБұрынғы нұсқада проблемалар болды:\nТегтер: ${feedbackContext.tags.join(', ')}\nПікір: ${feedbackContext.comment}\n\nОсы мәселелерді шеш және жақсартылған нұсқаны жаз.\n</regeneration_context>`
      : baseContext;

    // Generate method.md
    const methodResp = await callOpenAI(methodSystem, userMsg);
    const state2 = loadState();
    const lab2 = state2.labs.find(l => l.id === labId);
    lab2.method = methodResp.choices[0].message.content;
    addTokens(state2, labId, methodResp.usage);
    saveState(state2);

    // Generate practice.md
    const practiceResp = await callOpenAI(practiceSystem, userMsg);
    const state3 = loadState();
    const lab3 = state3.labs.find(l => l.id === labId);
    lab3.practice = practiceResp.choices[0].message.content;
    lab3.status = 'review';
    lab3.feedback = null;
    addTokens(state3, labId, practiceResp.usage);
    saveState(state3);

    console.log(`Done: ${labId}`);
  } catch (err) {
    const state4 = loadState();
    const lab4 = state4.labs.find(l => l.id === labId);
    lab4.status = 'error';
    lab4.error = err.message;
    saveState(state4);
    console.error(`Error generating ${labId}:`, err.message);
  }
}
```

- [ ] **Step 3: Add runQueue() function to server.js**

```javascript
let queueRunning = false;

async function runQueue() {
  if (queueRunning) return;
  queueRunning = true;

  while (true) {
    const state = loadState();
    if (state.config.queuePaused) {
      queueRunning = false;
      console.log('Queue paused.');
      return;
    }

    const next = state.labs.find(l => l.status === 'pending' || l.status === 'regenerating');
    if (!next) {
      queueRunning = false;
      console.log('Queue complete — all labs generated.');
      return;
    }

    const feedback = next.status === 'regenerating' ? next.feedback : null;
    await generateLab(next.id, feedback);
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add server.js
git commit -m "feat: generation queue with retry and token tracking"
```

---

## Task 6: API Endpoints

**Files:**
- Modify: `server.js` — add all REST routes before `app.listen`

- [ ] **Step 1: Add all API routes to server.js**

```javascript
// GET /api/stats — quick stats for header polling
app.get('/api/stats', (req, res) => {
  const state = loadState();
  const labs = state.labs;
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
  });
});

// GET /api/labs — list all labs (no content, just metadata)
app.get('/api/labs', (req, res) => {
  const state = loadState();
  res.json(state.labs.map(l => ({
    id: l.id, track: l.track, class: l.class,
    labNumber: l.labNumber, title: l.title, topic: l.topic,
    status: l.status, error: l.error,
    tokens: l.tokens,
  })));
});

// GET /api/labs/:id — single lab with full content
app.get('/api/labs/:id', (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  res.json(lab);
});

// POST /api/queue/start — start generation queue
app.post('/api/queue/start', (req, res) => {
  const state = loadState();
  state.config.queuePaused = false;
  saveState(state);
  runQueue();
  res.json({ ok: true });
});

// POST /api/queue/pause — pause after current lab finishes
app.post('/api/queue/pause', (req, res) => {
  const state = loadState();
  state.config.queuePaused = true;
  saveState(state);
  res.json({ ok: true });
});

// POST /api/labs/:id/approve — approve lab, save files to output/
app.post('/api/labs/:id/approve', (req, res) => {
  const state = loadState();
  const lab = state.labs.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Not found' });
  if (!lab.method || !lab.practice) return res.status(400).json({ error: 'Lab not generated yet' });

  const dir = path.join(__dirname, 'output', lab.track, String(lab.class));
  fs.mkdirSync(dir, { recursive: true });
  const slug = lab.id;
  fs.writeFileSync(path.join(dir, `${slug}-method.md`),   lab.method);
  fs.writeFileSync(path.join(dir, `${slug}-practice.md`), lab.practice);

  lab.status = 'approved';
  saveState(state);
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
  state.config.queuePaused = false;
  saveState(state);

  runQueue();
  res.json({ ok: true });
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
```

- [ ] **Step 2: Test API endpoints**

Start server: `node server.js`

```bash
# Check stats
curl http://localhost:3000/api/stats

# Check labs list
curl http://localhost:3000/api/labs | head -c 200

# Start queue (will begin generating)
curl -X POST http://localhost:3000/api/queue/start

# Pause queue
curl -X POST http://localhost:3000/api/queue/pause
```

Expected: stats returns JSON with counts, labs returns array of 60 items, start/pause return `{"ok":true}`.

- [ ] **Step 3: Commit**

```bash
git add server.js
git commit -m "feat: all API endpoints (stats, labs, approve, regenerate, export)"
```

---

## Task 7: Frontend Dashboard

**Files:**
- Create: `public/index.html`

- [ ] **Step 1: Create public/index.html**

```html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lab Generator</title>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f0f2f5; color: #333; height: 100vh; display: flex; flex-direction: column; }

    /* HEADER */
    #header {
      background: #1a1a2e; color: #fff; padding: 10px 20px;
      display: flex; align-items: center; gap: 24px; flex-shrink: 0;
    }
    #header h1 { font-size: 16px; font-weight: 700; color: #58a6ff; margin-right: 8px; }
    .stat { text-align: center; }
    .stat-val { font-size: 18px; font-weight: 700; }
    .stat-lbl { font-size: 10px; color: #8b949e; }
    .stat-val.green { color: #3fb950; }
    .stat-val.orange { color: #f0883e; }
    .stat-val.blue { color: #58a6ff; }
    .stat-val.red { color: #f85149; }
    #progress-bar-wrap { flex: 1; background: #30363d; border-radius: 4px; height: 8px; }
    #progress-bar { background: #3fb950; height: 8px; border-radius: 4px; transition: width 0.5s; width: 0%; }
    #queue-btn { padding: 6px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; }
    #queue-btn.start { background: #238636; color: #fff; }
    #queue-btn.pause { background: #f0883e; color: #fff; }

    /* LAYOUT */
    #main { display: flex; flex: 1; overflow: hidden; }

    /* LEFT PANEL */
    #left { width: 280px; background: #fff; border-right: 1px solid #d0d7de; display: flex; flex-direction: column; flex-shrink: 0; }
    #filters { padding: 10px; border-bottom: 1px solid #d0d7de; display: flex; flex-wrap: wrap; gap: 4px; }
    .filter-btn { padding: 3px 10px; border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 12px; font-size: 12px; cursor: pointer; }
    .filter-btn.active { background: #0969da; color: #fff; border-color: #0969da; }
    #lab-list { overflow-y: auto; flex: 1; }
    .lab-item {
      padding: 8px 12px; cursor: pointer; border-bottom: 1px solid #f0f2f5;
      display: flex; align-items: center; gap: 8px;
    }
    .lab-item:hover { background: #f6f8fa; }
    .lab-item.active { background: #dbeafe; }
    .lab-status { font-size: 14px; flex-shrink: 0; }
    .lab-info { flex: 1; min-width: 0; }
    .lab-title { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lab-meta { font-size: 10px; color: #8b949e; }

    /* RIGHT PANEL */
    #right { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    #preview-header { padding: 12px 20px; background: #fff; border-bottom: 1px solid #d0d7de; display: flex; align-items: center; gap: 12px; }
    #preview-title { font-weight: 700; font-size: 15px; flex: 1; }
    .tab-btn { padding: 4px 14px; border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .tab-btn.active { background: #0969da; color: #fff; border-color: #0969da; }
    #preview-content { flex: 1; overflow-y: auto; padding: 24px; }
    .markdown-body { max-width: 800px; line-height: 1.7; }
    .markdown-body h1 { font-size: 22px; margin-bottom: 12px; }
    .markdown-body h2 { font-size: 16px; margin-top: 20px; margin-bottom: 8px; color: #0969da; }
    .markdown-body ul, .markdown-body ol { padding-left: 20px; margin: 8px 0; }
    .markdown-body code { background: #f6f8fa; padding: 2px 5px; border-radius: 3px; font-size: 13px; }
    .markdown-body pre { background: #f6f8fa; padding: 12px; border-radius: 6px; overflow-x: auto; margin: 10px 0; }
    .markdown-body pre code { background: none; padding: 0; }
    #preview-actions { padding: 12px 20px; background: #fff; border-top: 1px solid #d0d7de; display: flex; gap: 8px; }
    .btn-approve { padding: 8px 20px; background: #238636; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-regen { padding: 8px 20px; background: #fff; color: #cf222e; border: 1px solid #cf222e; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-approve:hover { background: #2ea043; }
    .btn-regen:hover { background: #fff5f5; }

    /* REGEN PANEL */
    #regen-panel { padding: 16px 20px; background: #fff8f0; border-top: 2px solid #f0883e; }
    #regen-panel h3 { font-size: 14px; margin-bottom: 10px; color: #953800; }
    .tag-list { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .tag { padding: 4px 12px; border: 1px solid #d0d7de; background: #fff; border-radius: 12px; font-size: 12px; cursor: pointer; }
    .tag.selected { background: #fff3cd; border-color: #f0883e; }
    #regen-comment { width: 100%; padding: 8px; border: 1px solid #d0d7de; border-radius: 6px; font-size: 13px; resize: vertical; min-height: 60px; font-family: inherit; }
    #regen-actions { display: flex; gap: 8px; margin-top: 10px; }
    #btn-regen-submit { padding: 8px 20px; background: #cf222e; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }
    #btn-regen-submit:disabled { background: #d0d7de; cursor: not-allowed; }
    #btn-regen-cancel { padding: 8px 20px; background: #fff; border: 1px solid #d0d7de; border-radius: 6px; cursor: pointer; }

    #empty-state { display: flex; align-items: center; justify-content: center; flex: 1; color: #8b949e; font-size: 15px; }
  </style>
</head>
<body>

<!-- HEADER -->
<div id="header">
  <h1>Lab Generator</h1>
  <div class="stat"><div class="stat-val blue" id="s-generated">0/60</div><div class="stat-lbl">сгенерировано</div></div>
  <div class="stat"><div class="stat-val orange" id="s-review">0</div><div class="stat-lbl">на ревью</div></div>
  <div class="stat"><div class="stat-val green" id="s-approved">0</div><div class="stat-lbl">одобрено</div></div>
  <div class="stat"><div class="stat-val red" id="s-error">0</div><div class="stat-lbl">ошибки</div></div>
  <div class="stat"><div class="stat-val" id="s-cost">$0.00</div><div class="stat-lbl">потрачено</div></div>
  <div id="progress-bar-wrap"><div id="progress-bar"></div></div>
  <button id="queue-btn" class="start" onclick="toggleQueue()">▶ Запустить</button>
</div>

<!-- MAIN -->
<div id="main">

  <!-- LEFT: lab list -->
  <div id="left">
    <div id="filters">
      <button class="filter-btn active" onclick="setFilter('all', this)">Все</button>
      <button class="filter-btn" onclick="setFilter('iot', this)">IoT</button>
      <button class="filter-btn" onclick="setFilter('ai', this)">AI</button>
      <button class="filter-btn" onclick="setFilter('9', this)">9кл</button>
      <button class="filter-btn" onclick="setFilter('10', this)">10кл</button>
      <button class="filter-btn" onclick="setFilter('11', this)">11кл</button>
      <button class="filter-btn" onclick="setFilter('review', this)">👁 Ревью</button>
      <button class="filter-btn" onclick="setFilter('error', this)">❌ Ошибки</button>
    </div>
    <div id="lab-list"></div>
  </div>

  <!-- RIGHT: preview -->
  <div id="right">
    <div id="empty-state">Выбери лабораторку слева</div>
    <div id="preview-area" style="display:none; flex-direction:column; flex:1; overflow:hidden;">
      <div id="preview-header">
        <div id="preview-title"></div>
        <button class="tab-btn active" id="tab-method" onclick="switchTab('method')">method.md</button>
        <button class="tab-btn" id="tab-practice" onclick="switchTab('practice')">practice.md</button>
        <a href="/api/export" style="padding:6px 12px;background:#0969da;color:#fff;border-radius:6px;font-size:12px;text-decoration:none;">⬇ ZIP</a>
      </div>
      <div id="preview-content"><div class="markdown-body" id="md-body"></div></div>
      <div id="preview-actions">
        <button class="btn-approve" onclick="approveLab()">✓ Одобрить</button>
        <button class="btn-regen" onclick="showRegenPanel()">↺ Регенерировать</button>
      </div>
      <div id="regen-panel" style="display:none;">
        <h3>↺ Что не так?</h3>
        <div class="tag-list">
          <span class="tag" onclick="toggleTag(this)" data-tag="Слишком короткий">📏 Слишком короткий</span>
          <span class="tag" onclick="toggleTag(this)" data-tag="Плохой казахский">🇰🇿 Плохой казахский</span>
          <span class="tag" onclick="toggleTag(this)" data-tag="Не по теме">❌ Не по теме</span>
          <span class="tag" onclick="toggleTag(this)" data-tag="Нет Wokwi">🔧 Нет Wokwi</span>
          <span class="tag" onclick="toggleTag(this)" data-tag="Мало теории">📚 Мало теории</span>
          <span class="tag" onclick="toggleTag(this)" data-tag="Не для класса">🎯 Не для класса</span>
        </div>
        <textarea id="regen-comment" placeholder="Опиши конкретно что не так..." oninput="checkRegenBtn()"></textarea>
        <div id="regen-actions">
          <button id="btn-regen-cancel" onclick="hideRegenPanel()">Отмена</button>
          <button id="btn-regen-submit" disabled onclick="submitRegen()">↺ Регенерировать</button>
        </div>
      </div>
    </div>
  </div>

</div>

<script>
let labs = [];
let selectedId = null;
let activeTab = 'method';
let filterVal = 'all';
let queueRunning = false;

const STATUS_ICON = {
  pending: '○', generating: '⟳', review: '👁', approved: '✓',
  regenerating: '⟳', error: '❌',
};

// ── Polling ──────────────────────────────────────────────────────────────────
async function pollStats() {
  try {
    const stats = await fetch('/api/stats').then(r => r.json());
    document.getElementById('s-generated').textContent = `${stats.generated}/60`;
    document.getElementById('s-review').textContent = stats.review;
    document.getElementById('s-approved').textContent = stats.approved;
    document.getElementById('s-error').textContent = stats.error;
    document.getElementById('s-cost').textContent = `$${stats.costUsd.toFixed(2)}`;
    document.getElementById('progress-bar').style.width = `${Math.round(stats.approved / 60 * 100)}%`;
    queueRunning = stats.queueRunning;
    const btn = document.getElementById('queue-btn');
    if (queueRunning) { btn.textContent = '⏸ Пауза'; btn.className = 'pause'; }
    else { btn.textContent = '▶ Запустить'; btn.className = 'start'; }
  } catch (e) {}
}

async function pollLabs() {
  try {
    const data = await fetch('/api/labs').then(r => r.json());
    labs = data;
    renderList();
    // refresh preview if selected lab status changed
    if (selectedId) {
      const lab = labs.find(l => l.id === selectedId);
      if (lab && (lab.status === 'review' || lab.status === 'approved')) loadPreview(selectedId);
    }
  } catch (e) {}
}

setInterval(() => { pollStats(); pollLabs(); }, 2000);
pollStats(); pollLabs();

// ── List rendering ────────────────────────────────────────────────────────────
function setFilter(val, el) {
  filterVal = val;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderList();
}

function renderList() {
  const filtered = labs.filter(l => {
    if (filterVal === 'all') return true;
    if (filterVal === 'iot' || filterVal === 'ai') return l.track === filterVal;
    if (filterVal === '9' || filterVal === '10' || filterVal === '11') return String(l.class) === filterVal;
    if (filterVal === 'review') return l.status === 'review';
    if (filterVal === 'error') return l.status === 'error';
    return true;
  });

  const el = document.getElementById('lab-list');
  el.innerHTML = filtered.map(l => `
    <div class="lab-item ${l.id === selectedId ? 'active' : ''}" onclick="loadPreview('${l.id}')">
      <span class="lab-status">${STATUS_ICON[l.status] || '○'}</span>
      <div class="lab-info">
        <div class="lab-title">${l.title}</div>
        <div class="lab-meta">${l.track.toUpperCase()} · ${l.class}кл · #${l.labNumber}</div>
      </div>
    </div>
  `).join('');
}

// ── Preview ───────────────────────────────────────────────────────────────────
async function loadPreview(id) {
  selectedId = id;
  renderList();
  hideRegenPanel();

  const lab = await fetch(`/api/labs/${id}`).then(r => r.json());
  document.getElementById('empty-state').style.display = 'none';
  document.getElementById('preview-area').style.display = 'flex';
  document.getElementById('preview-title').textContent = `${lab.title} · ${lab.track.toUpperCase()} ${lab.class}кл`;
  renderTab(lab);

  // Show/hide action buttons based on status
  const actions = document.getElementById('preview-actions');
  actions.style.display = ['review', 'approved'].includes(lab.status) ? 'flex' : 'none';
}

function switchTab(tab) {
  activeTab = tab;
  document.getElementById('tab-method').classList.toggle('active', tab === 'method');
  document.getElementById('tab-practice').classList.toggle('active', tab === 'practice');
  if (selectedId) {
    fetch(`/api/labs/${selectedId}`).then(r => r.json()).then(lab => renderTab(lab));
  }
}

function renderTab(lab) {
  const content = activeTab === 'method' ? lab.method : lab.practice;
  const body = document.getElementById('md-body');
  if (content) {
    body.innerHTML = marked.parse(content);
  } else {
    const statusMsg = { pending: 'В очереди...', generating: '⟳ Генерируется...', error: `❌ Ошибка: ${lab.error}` };
    body.innerHTML = `<p style="color:#8b949e;padding:20px 0;">${statusMsg[lab.status] || 'Нет контента'}</p>`;
  }
}

// ── Actions ───────────────────────────────────────────────────────────────────
async function approveLab() {
  if (!selectedId) return;
  await fetch(`/api/labs/${selectedId}/approve`, { method: 'POST' });
  await pollLabs();
  await loadPreview(selectedId);
}

function showRegenPanel() { document.getElementById('regen-panel').style.display = 'block'; }
function hideRegenPanel() {
  document.getElementById('regen-panel').style.display = 'none';
  document.getElementById('regen-comment').value = '';
  document.querySelectorAll('.tag').forEach(t => t.classList.remove('selected'));
  document.getElementById('btn-regen-submit').disabled = true;
}

function toggleTag(el) { el.classList.toggle('selected'); }
function checkRegenBtn() {
  const hasComment = document.getElementById('regen-comment').value.trim().length > 0;
  document.getElementById('btn-regen-submit').disabled = !hasComment;
}

async function submitRegen() {
  if (!selectedId) return;
  const tags = [...document.querySelectorAll('.tag.selected')].map(t => t.dataset.tag);
  const comment = document.getElementById('regen-comment').value.trim();
  if (!comment) return;
  await fetch(`/api/labs/${selectedId}/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags, comment }),
  });
  hideRegenPanel();
  await pollLabs();
}

async function toggleQueue() {
  if (queueRunning) {
    await fetch('/api/queue/pause', { method: 'POST' });
  } else {
    await fetch('/api/queue/start', { method: 'POST' });
  }
  await pollStats();
}
</script>
</body>
</html>
```

- [ ] **Step 2: Test the full flow**

```bash
node server.js
```

Open `http://localhost:3000` in browser. Verify:
- Header shows 0/60 generated, $0.00
- Left panel shows all 60 labs as ○ pending
- Clicking a lab shows the preview panel with "В очереди..." message
- Clicking "▶ Запустить" starts generation (button changes to "⏸ Пауза")
- After first lab generates, it appears as 👁 in list, preview shows rendered Markdown
- "Одобрить" button saves to output/ and marks as ✓
- "Регенерировать" shows regen panel, submit button disabled until comment typed

- [ ] **Step 3: Commit**

```bash
git add public/index.html
git commit -m "feat: complete dashboard with monitoring, review, and regeneration"
```

---

## Task 8: Final Smoke Test

- [ ] **Step 1: Run full generation test with 2 labs**

Temporarily edit `data/labs.json` to mark all labs except first 2 as `"status": "skipped"` (or just stop the queue after 2 complete by pausing). Verify:

1. Both labs generate method.md and practice.md
2. Content is in Kazakh
3. method.md has sections: Оқу мақсаты, Негізгі ұғымдар, Сабақ жоспары, Мұғалімге кеңестер
4. practice.md has sections: Мақсат, Қажетті құралдар, Орындау қадамдары, Тексеру сұрақтары
5. IoT lab practice.md contains "Wokwi"
6. Token counts update in header
7. Approve saves files to `output/iot/9/` correctly
8. Regenerate with comment re-queues and generates fresh content

- [ ] **Step 2: Reset and run full generation**

Restore all labs to `"status": "pending"`, ensure `.env` has real API key, then:

```bash
node server.js
```

Open dashboard, click "▶ Запустить". Monitor until all 60 complete (~15-20 min with gpt-5.4-mini).

- [ ] **Step 3: Export ZIP**

Click the ⬇ ZIP button in the dashboard header after approving labs. Verify archive contains approved .md files.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: lab generator complete — ready for curriculum topics"
```

---

## Notes

**Before running full generation:**
- Fill in correct Kazakh topic titles in `data/labs.json` once curriculum plan is finalized (Task 2 has placeholder topics that should be replaced)
- Verify `.env` has valid `OPENAI_API_KEY` and correct `MODEL`

**To run 24/7 on home PC:**
```bash
# Install pm2 globally
npm install -g pm2
# Start server with auto-restart
pm2 start server.js --name lab-generator
pm2 save
pm2 startup  # follow instructions to auto-start on boot
```
