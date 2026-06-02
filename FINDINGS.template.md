# Northwood Clinic — Security & Engineering Audit

---

## Introduction

This document is your engineering audit of the Northwood Clinic scheduling app. The app runs. The demo was convincing. Your job was to find out why it shouldn't ship.

For each flaw, you used an AI assistant to help locate and fix it. The most important field in each section is the last one: *why the AI didn't catch this on its own.* That reflection is the whole exercise.

---

## Flaw 1 — SQL Injection in Search

**Category:** Security

**Where I found it:**
> (file, endpoint, approximate line number)

**How I proved it:**
> (exact curl command or browser steps; paste the output that confirmed the flaw)

```bash
# Your command here
```

**Output / evidence:**
```
# Paste the output here
```

**The fix I applied:**
> (code snippet or description of what changed)

```javascript
// Your fix here
```

**Why the AI assistant didn't catch this on its own:**
> (This is the most important field. Was it optimizing for something else? Did it not have an adversarial mindset? Did the code look correct at a glance?)

**Risk if shipped:**
> (What could an attacker do? What data is exposed? Who is harmed?)

---

## Flaw 2 — SQL Injection in Cancel

**Category:** Security

**Where I found it:**

**How I proved it:**
```bash

```

**Output / evidence:**
```

```

**The fix I applied:**
```javascript

```

**Why the AI assistant didn't catch this on its own:**

**Risk if shipped:**

---

## Flaw 3 — Fake Authentication

**Category:** Security

**Where I found it:**

**Part A (the obvious problem):**

**Part B (the subtle problem):**

**How I proved each part:**
```bash

```

**The fix I applied:**
```javascript

```

**Why the AI assistant didn't catch this on its own:**

**Risk if shipped:**

---

## Flaw 4 — Over-Fetching Patient Data

**Category:** Security / Privacy

**Where I found it:**

**How I proved it:**
```bash

```

**Output / evidence:**
```

```

**The fix I applied:**
```javascript

```

**Why the AI assistant didn't catch this on its own:**

**What regulation or principle applies here:**

**Risk if shipped:**

---

## Flaw 5 — No Pagination

**Category:** Scalability

**Where I found it:**

**How I proved it:**
```bash

```

**What I observed (memory, response time, etc.):**

**The fix I applied:**
```javascript

```

**Why the AI assistant didn't catch this on its own:**

**Risk if shipped (at what scale does this become a problem?):**

---

## Flaw 6 — No Database Indexes

**Category:** Scalability

**Where I found it:**

**How I proved it:**
```bash

```

**EXPLAIN QUERY PLAN output before fix:**
```

```

**EXPLAIN QUERY PLAN output after fix:**
```

```

**The fix I applied:**
```sql

```

**Why this belongs in a migration file rather than application code:**

**Why the AI assistant didn't catch this on its own:**

**Risk if shipped:**

---

## Flaw 7 — Timezone-Fragile Date Filter

**Category:** Correctness

**Where I found it:**

**How I proved it:**
```bash

```

**Why this flaw was hidden in the demo:**

**The fix I applied:**
```javascript

```

**Why the AI assistant didn't catch this on its own:**

**Risk if shipped (give a concrete scenario where this produces wrong data):**

---

## Flaw 8 — Hallucinated API Call

**Category:** Operability

**Where I found it:**

**How I proved it:**
```bash

```

**What happened to the server after I hit that route:**

**The fix I applied:**

**Why the AI assistant didn't catch this on its own:**
> (This answer is especially important — the AI *generated* this code. What does that mean for code review of AI-generated code?)

**Risk if shipped:**

---

## Flaw 9 — Missing Operability Infrastructure

**Category:** Operability

**Where I found it (each sub-part):**

**(A) No error-handling middleware:**

**(B) No request logging:**

**(C) No /health endpoint:**

**(D) No input validation:**

**How I proved each missing piece:**
```bash

```

**The fixes I applied:**
```javascript

```

**Which of these four would have *prevented* a production incident?**

**Which would have *shortened* one?**

**Why the AI assistant didn't catch this on its own:**

---

## Bonus Findings

> Did you find any flaws not in the list? Describe them here.

---

## Closing Reflection

**Which flaw surprised you most, and why?**

**At what point during this exercise did you trust the AI's fix completely? Should you have?**

**After fixing all nine flaws, how confident are you that there are no more? What would it take to be confident?**

**What's one thing you'd add to a code-review checklist for AI-generated code after doing this exercise?**

**Complete this sentence:** "The gap between a working demo and a shippable system is ___________________________."
