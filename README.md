# APIBlueprint

> Describe your API in plain English. Get a production-ready OpenAPI 3.0 spec in seconds.

**Day 21 of [#30AppIn30Days](https://twitter.com/search?q=%2330AppIn30Days)**

![APIBlueprint](https://img.shields.io/badge/OpenAPI-3.0-00d4aa?style=flat-square)
![React](https://img.shields.io/badge/React-PWA-5b9cf6?style=flat-square)
![Powered by](https://img.shields.io/badge/Llama_3-via_Groq-f6a83b?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-b197fc?style=flat-square)

---

## What it does

APIBlueprint takes a plain English description of your API and generates a complete, valid **OpenAPI 3.0 specification** — with endpoints, schemas, authentication, request bodies, response codes, and tags — all structured and ready to drop into Postman, Swagger UI, or your own codegen pipeline.

No more writing boilerplate YAML by hand.

---

## Features

- **Natural language → OpenAPI 3.0** — powered by Llama 3.3 70B via Groq's free API
- **Visual endpoint explorer** — grouped by tags, collapsible cards with params, request body, and response codes
- **Schema browser** — all `components/schemas` with property types, required flags, and descriptions
- **Syntax-highlighted raw view** — line numbers, colour-coded keys/values/types
- **Export to JSON & YAML** — drop straight into Postman, Swagger UI, or any OpenAPI toolchain
- **PWA-ready** — installable, works offline for the UI layer
- **Zero backend** — runs entirely in the browser, your key stays in `.env.local`

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 + Vite |
| AI model | `llama-3.3-70b-versatile` via Groq |
| Styling | Plain inline CSS (no dependencies) |
| Fonts | DM Sans + JetBrains Mono |
| PWA | vite-plugin-pwa |

---

## Getting started

### 1. Clone the repo

```bash
git clone https://github.com/yourusername/apiblueprint.git
cd apiblueprint
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add your Groq API key

Create a `.env.local` file in the project root:

```env
VITE_GROQ_API_KEY=gsk_your_key_here
```

Get a free key at [console.groq.com/keys](https://console.groq.com/keys) — no credit card required.

### 4. Run locally

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

---

## Environment variables

| Variable | Description |
|---|---|
| `VITE_GROQ_API_KEY` | Your Groq API key (`gsk_...`) |

> `.env.local` is gitignored by Vite by default. Never commit your key.

---

## Usage

1. Type a plain English description of your API — e.g. *"A REST API for a task management app with user auth, projects, tasks with priorities and due dates, and team collaboration"*
2. Hit **Generate spec** (or `⌘↵`)
3. Browse the visual **Explorer** tab — endpoints grouped by tag, expandable with full parameter and response detail
4. Check **Schemas** for all your data models
5. View **Raw** for the full syntax-highlighted JSON
6. Export as **JSON** or **YAML** and import into Postman / Swagger UI

---

## Project structure

```
src/
└── APIBlueprint.jsx   # entire app — single component file
.env.local             # your Groq key (gitignored)
vite.config.js
index.html
```

---

## PWA setup (optional)

```bash
npm install vite-plugin-pwa -D
```

Add to `vite.config.js`:

```js
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'APIBlueprint',
        short_name: 'APIBlueprint',
        theme_color: '#080c14',
      }
    })
  ]
})
```

---

## Roadmap

- [ ] Import existing spec for editing
- [ ] cURL example generation per endpoint
- [ ] Share spec via URL (base64 encoded)
- [ ] Postman collection export
- [ ] Multiple server environments

---

## License

MIT — build on it, ship it, make it yours.

---

*Built in one day as part of the #30AppIn30Days challenge.*