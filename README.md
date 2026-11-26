# Chat Stats

**Your group chat, decoded.** Private, on-device analytics for WhatsApp and Telegram exports: superlatives, heatmaps, reply speed, who-talks-to-whom, word trends, a replay of the chat's most chaotic 10 minutes, and a shareable _Wrapped_ story.

Nothing is uploaded. The file is read by your browser, analysed in a Web Worker, and a strict Content-Security-Policy stops the page from talking to any other origin.

Try it without a chat of your own: open the site and click **Explore a demo chat** (or append `?demo` to the URL).

## Features

| Area             | What you get                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overview**     | Narrative summary, KPI tiles, share of voice, busiest day, longest streak, longest silence, a calendar heatmap (click a day to zoom in) and 18 behaviour-based awards |
| **Activity**     | Messages over time (day / week / month, total or stacked by person), hour-of-day and weekday charts, a weekly punch card, per-person "body clocks", joins and leaves |
| **People**       | A profile per person (rhythm, signature words, go-to emoji, who they talk to most, longest message) and a sortable leaderboard                                      |
| **Words & emoji** | Word cloud, top words, signature words per person, emoji rankings split by person, message length, media types and most-shared sites                              |
| **Interactions** | Network graph, reply matrix, best duos, reply-speed distributions, ice breakers, conversation killers, class clowns and double texters                            |
| **Search**       | Full-text search with highlighting, per-person and monthly breakdowns, "show in context", and a word-trend comparison chart                                          |
| **Wrapped**      | A tap-through story (keyboard, tap and hold-to-pause) with slides you can save or share as PNGs                                                                       |
| **Replay**       | The busiest 10-minute window played back as a live chat                                                                                                              |

Every view responds to the **date-range** (presets, years, custom) and **people** filters. Stats export as JSON or CSV, and any view can be printed or saved as a PDF. Light and dark themes are both supported.

### Supported exports

- **WhatsApp, iPhone**: _Export Chat → Without Media_ (`.zip` or `_chat.txt`)
- **WhatsApp, Android**: _⋮ → More → Export chat → Without media_ (`.txt` or `.zip`)
- **Telegram Desktop**: _⋮ → Export chat history → Machine-readable JSON_ (`result.json`)

The parser handles day-first and month-first dates, 12- and 24-hour clocks, multi-line messages, iOS system notices that look like they were sent by the group, edited and deleted messages, polls, calls, locations and contact cards, typed attachments, and media placeholders in any language.

## Architecture

```
src/
  lib/chat/        Importers → one normalized ChatMessage model
    whatsapp.ts      WhatsApp .txt (Android + iOS)
    telegram.ts      Telegram result.json (keeps real reply links)
    load.ts          File / zip handling in the browser
    demo.ts          Seeded generator for the demo chat (emits real export text)
  lib/analysis/    Pure, fully serializable analysis
    analyze.ts       Single-pass engine → ChatStats
    awards.ts        Superlatives
    search.ts        Search, term trends, message context
    text.ts          Words, emoji sequences, links, laughter, stopwords (8 languages)
  workers/         Analysis Web Worker + promise RPC client (main-thread fallback)
  components/
    landing/         Landing page, dropzone, export guide
    dashboard/       Shell, filters, sections, Wrapped, Replay, context dialog
    charts/          Heatmaps, bars, timelines, network graph
```

- **Off the main thread.** The parsed chat lives in the worker. The UI only receives compact aggregates, so filter changes re-run in the worker and never block scrolling. About 300k messages analyse in roughly 2 seconds.
- **Platform-agnostic.** Analysis only sees `ChatMessage`, so supporting a new app means writing one importer.
- **Colors follow people.** Each person keeps their slot from the all-time ranking, whatever the filter. The categorical palette is validated for color-vision deficiency in both themes.
- **Worker bundling.** Turbopack doesn't bundle `new Worker(new URL(...))` yet, so `scripts/build-worker.mjs` (esbuild) prebuilds the worker into `public/`. This runs automatically before `dev` and `build`.

## Development

```bash
pnpm install
pnpm dev            # http://localhost:3000 (add ?demo to jump into the sample chat)
pnpm dev:worker     # optional: rebuild the worker on change while developing
pnpm check          # lint + typecheck + tests
pnpm build          # static export to ./out
```

CI runs lint, typecheck, tests and the build on every push and pull request. Pushes to `main` deploy to GitHub Pages under `/chat-stats`.

## Privacy

- No backend, analytics, cookies or accounts.
- In production the page ships a Content-Security-Policy with `connect-src 'self'`, so the browser itself blocks requests to other origins.
- Closing the tab discards everything. Nothing is written to storage except your theme preference.
