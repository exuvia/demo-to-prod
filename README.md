# demo-to-prod

> **"It works in the demo… and other lies we tell ourselves."**

A deliberately flawed clinic scheduling app on taking a web app from demo to production.

---

## Quick Start

```bash
npm install
npm run seed      # load 12 sample appointments (all today)
npm start         # http://localhost:3000
```

Open [http://localhost:3000](http://localhost:3000) to see the scheduling UI.

---

## The Rule

Use AI to find and fix the flaws. You supply the judgment about what's broken and whether the fix is right. The AI can generate code; it cannot tell you why the flaw matters.

---

## File Map

| Path | Purpose |
|---|---|
| `src/server.js` | Flawed application (9 planted bugs, each tagged `// FLAW n:`) |
| `scripts/seed.js` | Small seed (12 patients/appointments, all today) |
| `public/index.html` | Scheduling UI (modern single-page app, plain HTML + vanilla JS) |
| `FLAWS.md` | Student mission briefing |
| `FINDINGS.template.md` | Portfolio artifact template |
| `STRETCH.md` | Optional extensions |
| `solutions/server.fixed.js` | Hardened version (each fix tagged `// FIX n:`) |
| `solutions/ANSWER_KEY.md` | Instructor answer key with curl proofs |
| `solutions/verify.js` | Automated flaw assertions (Node 22+, node:sqlite) |

---

## Stack Rationale

No build step, no Docker, no framework by design. The flaws are in the backend. Minimal surface area keeps the demo load-free and the lesson focused.

- **Runtime**: Node.js (CommonJS, no transpilation)
- **Server**: Express 4
- **Database**: SQLite via Node's built-in `node:sqlite` (Node 22+, no native compilation)
- **Frontend**: Plain HTML + vanilla `fetch()` — no bundler, no framework

The point is not the stack. The point is what happens when you skip the boring parts.

---

## Seed Commands

```bash
npm run seed        # 12 rows, all scheduled today — good for UI demo
npm run seed:big    # ~1 million rows — exposes the scaling flaws immediately
```

`seed:big` will make the unindexed, unpaginated routes noticeably slow. That's intentional.

---

## Automated Verification

`solutions/verify.js` runs assertions against each of the 9 flaws programmatically.

```bash
npm run verify
```

> **Requires Node 22+** — uses the `node:sqlite` experimental built-in module. If you're on an earlier Node version, install via `nvm use 22` or run the curl-based proof commands in `solutions/ANSWER_KEY.md` instead.
