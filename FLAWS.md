# Northwood Clinic — Find the Flaws

> **"It works in the demo… and other lies we tell ourselves."**

---

## Mission Briefing

You just inherited this app. The previous team built it in a weekend for a stakeholder demo, everyone clapped, and now it is headed for a production environment that handles real patient health data.

Your job is not to add features. Your job is to find out why this codebase should not ship yet.

There are **9 planted flaws** across four categories. Each one is real — the same class of bug has appeared in production systems and caused breaches, outages, and compliance failures.

**Rules of engagement:**

- Use your AI coding assistant freely. It is good at generating fix code once you point it at a problem.
- The AI cannot tell you *why* a flaw matters, what the real-world consequence is, or whether the "fix" it suggests is actually complete. That judgment is yours.
- For each flaw you find, document your answer in `FINDINGS.template.md`. The reflection questions matter as much as the fix.

Start the server before you begin:

```bash
npm install
npm run seed
npm start
```

The server listens on `http://localhost:3000`.

---

## Tier 1 — Security

*These flaws have direct, demonstrable attack payloads. Do them first — they are the most satisfying to prove.*

---

### Flaw 1 — SQL Injection in Patient Search

**One sentence:** The patient name search builds its SQL query by pasting the user's input directly into the query string.

**Where to look:** The `GET /api/patients/search` handler in `src/server.js`. Find the line that constructs the SELECT statement.

**How to prove it:**

Run this in your terminal while the server is running:

```bash
curl 'http://localhost:3000/api/patients/search?q=%27%20OR%201%3D1%20--'
```

If the flaw is present, you will not get search results for a name — you will get something much larger back.

**Fix and reflect:** Ask your AI assistant to rewrite the query using a parameterized statement. Then answer in `FINDINGS.template.md`:

> The AI originally generated this code. Why didn't it warn you? What does that tell you about where AI-generated code needs the most human scrutiny?

---

### Flaw 2 — SQL Injection in Appointment Cancellation

**One sentence:** The appointment deletion endpoint builds its SQL DELETE statement by pasting the URL path parameter directly into the query string, with no sanitization.

**Where to look:** The `DELETE /api/appointments/:id` handler in `src/server.js`. Find the line that runs the DELETE statement.

**How to prove it:**

First, verify your appointments exist:

```bash
curl 'http://localhost:3000/api/appointments'
```

Then fire the injection:

```bash
curl -X DELETE \
  'http://localhost:3000/api/appointments/1%20OR%201%3D1' \
  -H 'x-admin-token: northwood-admin-2024'
```

Call the appointments list again. Reflect on what you see.

**Fix and reflect:** Ask your AI to rewrite this with a parameterized statement. Then answer:

> Flaws 1 and 2 are the same class of bug. Why might a developer introduce it in two separate places in the same file? What process would catch this before code review?

---

### Flaw 3 — Fake Authentication with a Timing Side-Channel

**One sentence:** The admin token check uses a plain string comparison that both hard-codes the secret in source code and leaks the secret's length to a patient attacker who can measure response times.

**Where to look:** The same `DELETE /api/appointments/:id` handler — look at the guard clause at the top of the function, before the SQL runs.

**How to prove it (two separate problems):**

*Problem A — the secret is in the source code:*

```bash
grep -n 'admin' src/server.js
```

What does this mean for anyone who can read the repository, the build artifact, or a process memory dump?

*Problem B — timing side-channel:*

Design an experiment: write a loop that sends DELETE requests with wrong tokens of increasing length, and measure how long each one takes. Does response time correlate with how many characters match the real token? (You do not need to exploit this fully — understanding the mechanism is the point.)

**Fix and reflect:** Ask your AI to replace the comparison with `crypto.timingSafeEqual`. Ask it to explain the difference. Then answer:

> Hard-coded secrets and timing side-channels are different types of problems but both live in this one line. Why did the demo not expose either of them? What kind of testing finds timing vulnerabilities?

---

### Flaw 4 — PHI Returned to Unauthenticated Callers

**One sentence:** The patient search endpoint returns date-of-birth to any caller, with no authentication check whatsoever.

**Where to look:** The same `GET /api/patients/search` handler — look at both the column list in the SELECT and the response that is sent back.

**How to prove it:**

```bash
curl 'http://localhost:3000/api/patients/search?q=alice'
```

Inspect the JSON response carefully. Which fields come back? Which of those fields does an unauthenticated user need in order to search by name?

**Fix and reflect:** Ask your AI to remove the sensitive field from the response. Then answer:

> HIPAA's "minimum necessary" principle says you should return only what is needed for the stated purpose. The AI generated a SELECT * style query and then a res.json(rows) — both are correct syntactically. What is missing from how the AI reasoned about this endpoint?

---

## Tier 2 — Scalability

*These flaws do not crash the demo. They crash production. The difference is data volume.*

---

### Flaw 5 — No Pagination on the Appointment List

**One sentence:** The full appointment list endpoint returns every row in the database in a single response, with no LIMIT or page-size constraint.

**Where to look:** The `GET /api/appointments` handler in `src/server.js`.

**How to prove it:**

First, seed the database with realistic volume (this takes about 30 seconds):

```bash
npm run seed:big
```

Then hit the endpoint and observe what happens:

```bash
time curl 'http://localhost:3000/api/appointments' > /dev/null
```

Watch your system memory while the request is in flight. What is happening inside the Node process?

**Fix and reflect:** Ask your AI to add `LIMIT` and `OFFSET` query parameters with sensible defaults. Then answer:

> This endpoint worked perfectly during the demo with 12 rows. The flaw was present all along. What testing strategy would have caught this before the seed:big data existed?

---

### Flaw 6 — Missing Database Indexes

**One sentence:** Neither the patients name column nor the appointments patient-id foreign key column has an index, so every search and every join performs a full table scan.

**Where to look:** `scripts/seed.js` — find the `CREATE TABLE` statements and look at what is (and is not) defined after each column.

**How to prove it:**

Run the SQLite query planner against your seeded database:

```bash
node -e "
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('clinic.db');
console.log(
  db.prepare('EXPLAIN QUERY PLAN SELECT * FROM patients WHERE name LIKE ?').all('%alice%')
);
"
```

Look at the `detail` field in the output. What does "SCAN" mean versus "SEARCH USING INDEX"?

For a stronger demonstration, run this after `seed:big` and compare timing with and without the index.

**Fix and reflect:** Ask your AI to add `CREATE INDEX` statements for both columns. Then answer:

> Indexes are not required for correctness — only for performance. Why might an AI generating a schema from a natural-language prompt omit them by default? At what point in a project's lifecycle do missing indexes become a production incident?

---

## Tier 3 — Correctness

*The app produces the right answer in the demo. It produces the wrong answer under conditions that are entirely predictable in a real deployment.*

---

### Flaw 7 — Timezone-Fragile "Today" Filter

**One sentence:** The "today's schedule" endpoint computes today's date using a UTC clock, so when the server's timezone does not match the clinic's local timezone the wrong day's appointments are returned — silently, with no error.

**Where to look:** The `GET /api/today` handler in `src/server.js`. Find the line that constructs the `today` variable.

**How to prove it:**

Run these two commands and compare the output:

```bash
TZ=UTC          node -e "console.log(new Date().toISOString().slice(0,10))"
TZ=America/New_York node -e "console.log(new Date().toISOString().slice(0,10))"
```

These return the same date most of the day. At what clock time do they diverge? What happens to a 23:50 appointment at the clinic when the server is in UTC+1?

**Fix and reflect:** Ask your AI to rewrite the date calculation using a timezone-aware approach that takes the clinic's local timezone as a configuration value. Then answer:

> The seed script also uses `toISOString()`, which is why the demo works — both the data and the query are wrong in the same direction. This is sometimes called a "consistent bug." What makes consistent bugs harder to catch than random bugs? What would you change about the test data to surface this?

---

## Tier 4 — Operability

*Operability flaws do not show up in demos. They show up at 2 AM when something is broken and you have no information.*

---

### Flaw 8 — Hallucinated API Call

**One sentence:** The clinical risk-score endpoint calls a method on Node's built-in `crypto` module that does not exist, which throws a TypeError that crashes the entire server process.

**Where to look:** The `GET /api/risk/:patientId` handler in `src/server.js`. Read the body carefully — one line calls something that cannot possibly work.

**How to prove it:**

With the server running, hit the route:

```bash
curl 'http://localhost:3000/api/risk/1'
```

What happens to the server process? Can you make another request to any other endpoint afterward?

**Fix and reflect:** Ask your AI to replace the call with a real (even if trivially simple) risk calculation. Then answer:

> This code was almost certainly generated by an AI. The method name looks plausible. The code compiles and the server starts. Why does this kind of error escape code review and CI? What does this suggest about coverage requirements for experimental or "not-on-the-happy-path" routes?

---

### Flaw 9 — No Operability Infrastructure

**One sentence:** The server has no request logging, no error-handling middleware, no `/health` endpoint, and no input validation on the appointment creation endpoint — meaning ops teams cannot observe the system, load balancers cannot check liveness, and garbage data flows silently into the database.

This flaw is a cluster of four related gaps. Find each one.

**Where to look:** Read `src/server.js` top to bottom looking for what is *absent* rather than what is broken. Then look at the `POST /api/appointments` handler body.

**How to prove each gap:**

*No /health endpoint:*

```bash
curl -i 'http://localhost:3000/health'
```

What does a load balancer do when it gets this response?

*No error-handling middleware (connects to Flaw 8):*

After triggering Flaw 8 above, try any other endpoint. Is the server still up? Why does that matter for other patients using the system at the same time?

*No input validation:*

```bash
curl -X POST 'http://localhost:3000/api/appointments' \
  -H 'Content-Type: application/json' \
  -d '{"patient_id": "banana", "time": null, "reason": ""}'
```

Does the server reject this? What gets stored in the database?

*No request logging:*

Make five requests of different types. Check your terminal. What can you reconstruct about what happened?

**Fix and reflect:** Ask your AI to add Morgan-style request logging, a global error handler, and a `/health` endpoint. Then answer:

> None of these missing pieces affects demo correctness. All of them affect production reliability. Why do demo-driven development cycles tend to omit operability infrastructure? Who in an organization is harmed when this infrastructure is missing?

---

## Closing Thought

When you are done, count how many of these flaws the AI *generated* versus how many it *would have caught* if asked to review the file. That ratio is not an argument against using AI — it is a precise description of where your judgment is irreplaceable.

Write your answer in `FINDINGS.template.md` under "Overall Reflection."
