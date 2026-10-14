# MacroHub

A single-file PWA for daily macro estimation. Paste a meal description and/or upload photos or PDFs — MacroHub calls Claude, GPT-5.5, Gemini, and Grok simultaneously, shows itemized macro tables from each, calculates statistics across all results, and emails a full session log before clearing.

Installable on iPhone via Safari → Add to Home Screen. No backend, no build step, no framework.

---

## Features

### Input
- **Text** — describe your meal in natural language
- **Photos or PDFs** — up to 20 photo-equivalent items; PDFs render page-by-page
  client-side (via pdf.js) into the same photo pipeline, capped at 10 pages per PDF;
  everything auto-resizes to 1500px and auto-batches into chunks of 10 per API call
- **Both together** — AIs cross-reference photo and text for better accuracy
- Either text or photo/PDF required; both optional together

### AI estimation
- Calls Claude (Fable 5), GPT-5.5, Gemini 3.5 Flash, and Grok 4.3 in parallel
- Each returns an itemized JSON breakdown: calories, protein, carbs, fat, saturated fat, fiber
- Results render live as each AI responds — no waiting for all four
- Per-card "⧉ copy" button copies just that AI's itemized breakdown + totals as plain
  text, for logging one AI's numbers directly when it nails a meal

### Statistics
- **5m** — Min / Mean / Median / Mode / Max across all AI calorie totals
- **5m+** — Conservative ceiling: max for cal/carb/fat/sat fat, min for protein/fiber
- Each 5m+ value labeled with the contributing AI in its color (Claude orange, GPT-5.5 green, Gemini blue, Grok purple)
- Source attribution pills showing each AI's calorie total

### Multi-turn conversation
- Full conversation history maintained per AI across the session
- **Follow-up input** — text and/or photos; at least one required
- Follow-up responses include plain-English explanation of what changed and why, plus updated numbers
- 5m and 5m+ update automatically after every follow-up

### Raw output
- Each full table card has a "raw ↕" toggle showing the complete JSON response per turn, with prose explanations where present

### Nourish summary
- "🥗 copy for Nourish" button synthesizes the entire session via Claude
- Averages item macros across all AIs; uses 5m+ values for totals
- Incorporates all follow-up corrections
- Plain-text output ready to paste into Nourish food diary
- One-tap copy button; regenerate button for a fresh synthesis

### Email logging
- "✉ send log" button available after estimates complete (in header and below follow-up input)
- Also fires automatically when "↺ new meal" is tapped
- Email includes: date/time, meal description, top items by calorie, per-AI totals, 5m stats, 5m+ ceiling, full AI outputs with JSON per turn
- Recipient address configurable in settings (defaults to echolightening@gmail.com, persists to localStorage)
- Powered by EmailJS (free tier: 200 emails/month)

---

## Setup

### 1. API Keys

| Service | Where to get it | Starts with |
|---|---|---|
| Anthropic (Claude) | platform.anthropic.com → API Keys | `sk-ant-` |
| OpenAI (GPT-5.5) | platform.openai.com → API Keys | `sk-` |
| Google (Gemini) | aistudio.google.com → Get API Key | `AIza` |
| xAI (Grok) | console.x.ai → API Keys | `xai-` |

All four are pay-as-you-go. At daily meal logging volume (~1 query/day), expect under $3/month total across all four. Gemini has a free tier.

**Setting up a second device?** Settings → "⇪ export settings" on an existing device
copies all 4 API keys + all 3 EmailJS values as a JSON blob; Settings → "⇩ import
settings" on the new device pastes and applies it — no retyping. Import merges (only
overwrites keys present in the pasted blob), so you can import a partial blob without
clobbering keys already saved on that device.

### 2. EmailJS (for email logging)

1. Sign up at emailjs.com
2. Add Gmail as a service → connect your Gmail account → copy **Service ID**
3. Create a template with `{{to_email}}` / `{{subject}}` / `{{message}}` → copy **Template ID**
4. Account → General → copy **Public Key**

### 3. Deploy

Upload `index.html` to any static host. Recommended: GitHub Pages (free).

1. Create a GitHub repo
2. Upload `index.html` — rename to `index.html` if needed
3. Settings → Pages → Branch: main, folder: / (root) → Save
4. Your URL: `yourusername.github.io/reponame`

### 4. Install on iPhone

1. Open the URL in **Safari**
2. Share button → **Add to Home Screen**
3. Name it "MacroHub" → Add
4. Opens full-screen like a native app

### 5. Enter keys in app

Tap "configure keys ↓" → paste all API keys and EmailJS credentials → "save keys locally"

AI keys are stored in localStorage on your device only and are never transmitted anywhere except directly to each AI's API endpoint. The separate sync credentials (see History, persistence and sync below) are a different case.

---

## History, persistence and sync

**History.** Every estimated meal is saved on-device in IndexedDB (database `macrohub`) as soon as it
is estimated, not only when you tap "new meal". The History panel browses meals by date, searches
them, and shows a details view (full text, all macros). Per row you can reuse a meal (pulls it back
into the input), delete it (a tombstone, so deletes sync), scale the whole meal by 1.5x/2x/any
factor, or scale a single item by 0.5x/1.5x/2x/any factor.

**Sync (optional).** Configure "configure sync" with a data repo (`owner/name`, a separate PRIVATE
repo, not this deploy repo) and a GitHub personal access token. Sync is automatic (debounced after
edits, every 5 minutes while the tab is visible, and once on page load) and merges last-write-wins
per meal. The meal log is stored as one `meals.json` in that repo, AES-GCM encrypted by default
(key derived from your passphrase with PBKDF2-SHA256). If encryption is on locally and the repo
file is plaintext, sync refuses to merge it.

**What leaves the device, and where credentials live:**
- The sync PAT is sent to `api.github.com` (as a Bearer token) on every sync, along with your
  (encrypted, if enabled) meal log. Use a fine-grained token scoped to the data repo only
  (Contents: read/write).
- The sync PAT **and the encryption passphrase are stored in plain localStorage** on this device,
  next to the AI keys. Encryption protects the log from exposure on GitHub's side; it does not
  protect against script running in this page's origin, or against someone with access to this
  browser profile.
- The PAT and passphrase are not included in "export settings".
- The page makes three fetches from jsDelivr: `@emailjs/browser` (pinned to an exact version) and
  `pdfjs-dist@3.11.174`, both `<script>` tags with Subresource Integrity hashes; plus the pdf.js worker
  (`pdf.worker.min.js`, version-pinned by path but NOT hash-verified — a Worker URL can't carry SRI;
  loaded only when a PDF is uploaded). CDN integrity is therefore not yet complete.

---

## Models used

| AI | Model | Notes |
|---|---|---|
| Claude | `claude-fable-5` | Vision + text; requires `anthropic-dangerous-direct-browser-access: true` + `anthropic-beta: server-side-fallback-2026-06-01` headers; falls back to `claude-opus-4-8` in-request on a safety-classifier refusal |
| GPT-5.5 | `gpt-5.5` | Vision + text; requires `max_completion_tokens` (rejects the legacy `max_tokens`) |
| Gemini | `gemini-3.5-flash` | Vision + text |
| Grok | `grok-4.3` | Vision + text natively (no separate vision model) |

---

## Architecture

Single HTML file. No dependencies except EmailJS and pdf.js, both loaded via plain
`<script src>` CDN tags. Session state (results, raw responses, conversation history) is in memory; meals persist in IndexedDB; keys and sync credentials are in localStorage.
No server, no backend, no data leaves the device except direct API calls to each AI
provider, EmailJS, and (if sync is configured) api.github.com.

```
index.html
├── <style>          — all CSS, dark theme, iOS safe areas
├── <body>           — settings panel (+ export/import), meal input, photo grid,
│                      AI cards (+ per-AI copy button), follow-up, 5m/5m+,
│                      full tables, Nourish summary section
└── <script>
    ├── State        — photos, followupPhotos, results, rawResponses, histories
    ├── Keys         — localStorage get/set with defaults
    ├── Settings I/O — exportSettings, importSettings (merge semantics)
    ├── Image        — resizeImage (canvas), pdfPageToPhoto/pdfFileToPhotos,
    │                  filesToPhotos, handleImages, renderPhotoGrid
    ├── API          — callClaude, callOpenAI, callGemini, callGrok
    ├── runAI        — per-AI orchestrator: batching, history, parsing, merging
    ├── runAll       — parallel Promise.allSettled across all AIs
    ├── sendFollowup — handles text+photo/PDF followups, passes to runAI
    ├── updateFiveM  — 5m stats + 5m+ with source attribution
    ├── copyAiResult — per-AI plain-text copy of the latest breakdown
    ├── generateNourish — Claude synthesis call → plain-text diary entry
    ├── buildEmailSummary — formats full session for email
    ├── sendMealEmail — EmailJS send
    └── newMeal      — sends email, clears all state
```

---

## Photo limits

| AI | Per-request limit | Notes |
|---|---|---|
| Claude | 20 images | Max 1500px per image (enforced by client-side resize) |
| GPT-5.5 | 10 images | Binding constraint — batch size set to 10 |
| Gemini | 3,600 images | No practical limit |
| Grok | ~20 images | Token-budget constrained in practice |

App enforces max 20 photos total, batched into chunks of 10 per API call. Second batch
instructs AI to add items to the first estimate. PDFs count against the same 20-item
total — each page becomes one photo-equivalent item (max 10 pages per PDF).

---

## Macro fields

| Field | Key | Notes |
|---|---|---|
| Calories | `cal` | kcal |
| Protein | `pro` | grams |
| Carbohydrates | `carb` | grams |
| Total fat | `fat` | grams |
| Saturated fat | `satfat` | grams |
| Fiber | `fiber` | grams |

---

## 5m+ logic

Conservative ceiling for logging on the safe side:

- **Max** across AIs: calories, carbs, fat, saturated fat
- **Min** across AIs: protein, fiber

Used as the totals line in the Nourish summary output.
