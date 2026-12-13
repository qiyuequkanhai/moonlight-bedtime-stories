# 🌙 Moonlight Bedtime Stories · 月亮睡前故事

A personalized AI bedtime story generator for children ages 2–6.
A parent enters the child's name, age, and favorite things (plus an optional
theme) and gets a gentle 600–800-character bedtime story with an illustration
and read-aloud playback. Bilingual UI （中文 / English); the story language
follows the UI language.

Built for **Merry Shipmas 2026** (Dec 13–20). The first real user is the
builder's two-year-old daughter — the default story is hers: 宝宝， age 2,
loves yogurt （酸奶）.

## How it works

- **Story generation** — server-side `POST /api/story` calls any
  OpenAI-compatible chat-completions provider. The prompt is the product:
  short repetitive sentences, one small cozy event, one interactive echo
  line the child can say along with ("好吃！" / "Yummy!"), a brush-teeth /
  pajamas / tuck-in ritual, a tiny dream journey, and a triple good-night
  closing. Nothing scary, no separation, no punishment.
- **Never-broken demo** — if no API key is configured (or the provider
  fails), a built-in template generator produces a complete personalized
  story with the same structure. The public link always works.
- **Illustration** — Day 1 renders a generated SVG moonlit scene keyed to
  the story theme (moon / sea / forest / train / rain / snow / garden /
  stars). The API already returns `illustration.scene` + `theme` so a real
  image model can replace it without changing the frontend contract.
- **Read-aloud** — browser `speechSynthesis`: free, no key, gentle rate,
  paragraph highlighting, pause/resume/stop. Picks a Chinese voice when the
  story is Chinese.

## Run locally

Requires Node ≥ 18. No dependencies, nothing to install.

```bash
cd app
node server.js
# → http://localhost:3000
```

With a real LLM (optional):

```bash
LLM_API_KEY=sk-... LLM_MODEL=gpt-4o-mini node server.js
```

## Environment variables

See `.env.example`. All optional — without a key the template generator runs.

| Variable       | Default                     | Purpose                                   |
| -------------- | --------------------------- | ----------------------------------------- |
| `LLM_API_KEY`  | _(empty)_                   | OpenAI-compatible provider key            |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Provider base URL                         |
| `LLM_MODEL`    | `gpt-4o-mini`               | Model name                                |
| `PORT`         | `3000`                      | Local/VPS server port (ignored on Vercel) |

No secrets live in the code; keys come only from the environment.

## Deploy

### Vercel (recommended for the submission link)

The repo is Vercel-ready: `public/` is served statically and `api/story.js`
is the serverless story endpoint (`vercel.json` included).

```bash
npm i -g vercel   # if needed
cd app
vercel --prod
```

Then in the Vercel dashboard → Project → Settings → Environment Variables,
add `LLM_API_KEY` (and optionally `LLM_BASE_URL` / `LLM_MODEL`), and redeploy.
The resulting `https://<project>.vercel.app` link opens for anyone, no login.

### Plain VPS

```bash
cd app
LLM_API_KEY=sk-... PORT=3000 node server.js
```

Put it behind your reverse proxy (nginx/Caddy) for HTTPS, e.g. Caddy:

```
stories.example.com {
    reverse_proxy localhost:3000
}
```

Use a process manager (systemd, pm2) to keep it running.

## API

`POST /api/story`

```json
{ "name": "宝宝", "age": 2, "favorites": "酸奶", "theme": "大海边", "language": "zh" }
```

Response: `{ title, paragraphs[], story, language, source: "llm" | "fallback",
illustration: { scene, theme }, input }`

`GET /api/health` → `{ ok: true, llmConfigured: boolean }` (local/VPS server)

## File layout

```
app/
  server.js          zero-dependency Node server (local / VPS)
  api/story.js       Vercel serverless entry (same core)
  lib/story-core.js  prompt design + LLM call + fallback generator
  public/
    index.html       single-page UI
    styles.css       moonlit theme
    app.js           i18n, SVG scenes, speechSynthesis player
  .env.example       documented env vars
  vercel.json        Vercel config
```

## Roadmap (hackathon week)

- Day 2: wire the real LLM key (Shipmas OpenAI credit), tune prompt against
  the sample story's rhythm.
- Day 3: real illustration via image API; first real test with the daughter,
  feed her reactions back into the prompt.
- Day 4: story shelf (save/re-listen) + share card for parent groups.
- Day 5: deploy, 3–5 parent testers.
- Day 6–7: iterate, demo video, submit.
