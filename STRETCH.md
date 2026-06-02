# Stretch Extensions

These are optional. Neither is required to complete the audit. Both are designed to push the "engineering judgment" question into new territory.

---

## Extension A — Agentic Appointment Reminders

### The idea

Write an agent that looks up tomorrow's appointments and drafts a reminder message for each patient. The agent uses the Claude API (or a stub that returns plausible-looking output) to compose a short, personalized message: appointment time, provider name, what to bring.

### The constraint that matters

**The agent drafts. It never sends.**

Every draft must pass through a human review step before any message is dispatched. This is not a UX nicety — it is the trust boundary. The code should make it impossible to skip: the send function is not called from within the agent loop; it only becomes available after a human has seen the draft and explicitly approved it.

### What to build

1. A `reminders/draft.js` script that calls the agent, collects drafts, and writes them to a file or stdout.
2. A `reminders/send.js` script (or a simple CLI prompt) that shows each draft and asks: "Send this? [y/N]". Only a `y` response triggers dispatch (which in the demo is just a `console.log`).
3. The two scripts are intentionally separate. They cannot be chained automatically without a human in the middle.

### Where the checkpoint lives

The trust boundary is between `draft.js` exiting and `send.js` running. There is no pipe. There is no `--auto-approve` flag. The gap is deliberate.

### Discussion questions

- What could go wrong if you removed the checkpoint and let the agent send directly?
- A patient receives a reminder for the wrong appointment. Who is responsible — the developer, the operator, the AI provider?
- What does "human-in-the-loop" actually mean when the human approves 200 drafts in 90 seconds without reading them?
- In a HIPAA-regulated context, what additional constraints would apply to a system that handles appointment data and patient contact information?
- At what scale does the human review step become the bottleneck? What would you do then?

---

## Extension B — React Port

### The idea

Port `public/index.html` to a React SPA using Vite (or Create React App). Reproduce the same UI: today's schedule, patient search, cancel button. Make it look better.

### What you'll notice

The UI becomes cleaner. Component boundaries make the code easier to reason about. JSX auto-escapes string interpolation, which eliminates the XSS vector from the original `innerHTML` rendering.

**None of the other 8 flaws move.**

- The SQL injection in `/api/patients/search` is still there.
- The SQL injection in `DELETE /api/appointments/:id` is still there.
- The hard-coded admin token is still in the request header — now it's just inside a React component instead of a `<script>` tag.
- The missing indexes are still missing.
- The hallucinated `crypto.predictRisk()` still throws at runtime.
- The missing pagination still returns the full table.
- The timezone-fragile today-filter is still broken near midnight.

### Reflection questions

- Which flaws does React's component model actually prevent? (XSS via JSX auto-escaping, arguably. What else?)
- Which flaws is React completely blind to? List them.
- Why does "we rewrote the frontend" feel like progress even when the backend is unchanged?
- A junior engineer says: "We're using React now, so it's more secure." How do you respond?
- What would a real security improvement at the frontend layer look like — one that actually changes the attack surface?

### The lesson

Rewriting the UI in a modern framework is a legitimate engineering improvement. It is not a security audit. These are different activities, and conflating them is how vulnerabilities survive rewrites.
