'use strict';
// Northwood Clinic — appointment scheduling
// "It works in the demo… and other lies we tell ourselves."
//
// Each deliberate flaw is tagged: // FLAW n: one-line summary

const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const crypto = require('crypto');

const app = express();
const db = new DatabaseSync(path.join(__dirname, '..', 'clinic.db'));

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// FLAW 9: No request-logging middleware. Ops has no visibility into traffic.


// ── Today's schedule ─────────────────────────────────────────────────────────
app.get('/api/today', (req, res) => {
  // FLAW 7: toISOString() returns UTC. If the server's timezone differs from the
  // clinic's local timezone, 'today' is silently wrong — especially near midnight.
  // The LIKE filter looks correct because every seed row uses the same UTC clock.
  const today = new Date().toISOString().slice(0, 10);

  // FLAW 7: String LIKE on a text timestamp is fragile. Works only because the
  // seed stored all times in UTC. An appointment at 23:50 UTC is tomorrow in UTC+1.
  const rows = db.prepare(
    `SELECT a.id, a.time, a.reason, p.name
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     WHERE a.time LIKE '${today}%'`
  ).all();

  res.json(rows);
});


// ── Patient name search ───────────────────────────────────────────────────────
app.get('/api/patients/search', (req, res) => {
  const q = req.query.q || '';

  // FLAW 1: q is interpolated directly into the SQL string. No sanitisation.
  // Payload: ?q=' OR 1=1 --   →  dumps every row in the patients table.
  const rows = db.prepare(
    `SELECT id, name, dob, phone FROM patients WHERE name LIKE '%${q}%'`
  ).all();

  // FLAW 4: dob is returned to any unauthenticated caller. HIPAA cares.
  res.json(rows);
});


// ── Full appointment list (admin / reporting) ─────────────────────────────────
app.get('/api/appointments', (req, res) => {
  // FLAW 5: No LIMIT or pagination. Twelve rows feel instant.
  // After `npm run seed:big` this pulls 1 000 000 rows into the Node process.
  const rows = db.prepare(
    `SELECT a.id, a.time, a.reason, p.name
     FROM appointments a
     JOIN patients p ON a.patient_id = p.id
     ORDER BY a.time`
  ).all();
  res.json(rows);
});


// ── Cancel an appointment ─────────────────────────────────────────────────────
app.delete('/api/appointments/:id', (req, res) => {
  // FLAW 3: === is not constant-time. An attacker can measure response latency
  // to enumerate the secret one character at a time (timing side-channel).
  // Also: the secret is a hard-coded plaintext string, not a real identity/role.
  if (req.headers['x-admin-token'] !== 'northwood-admin-2024') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const { id } = req.params;

  // FLAW 2: id comes from the URL and is interpolated directly into SQL.
  // Payload: DELETE /api/appointments/1 OR 1=1
  //   → DELETE FROM appointments WHERE id = 1 OR 1=1
  //   → wipes the entire appointments table.
  db.prepare(`DELETE FROM appointments WHERE id = ${id}`).run();

  res.json({ ok: true });
});


// ── Create appointment ────────────────────────────────────────────────────────
app.post('/api/appointments', (req, res) => {
  const { patient_id, time, reason } = req.body;

  // FLAW 9: Zero input validation. patient_id can be undefined, a string, or
  // a negative number. time can be "banana". SQLite will accept it silently.
  const result = db.prepare(
    'INSERT INTO appointments (patient_id, time, reason) VALUES (?, ?, ?)'
  ).run(patient_id, time, reason);

  res.json({ id: Number(result.lastInsertRowid) });
});


// ── Clinical risk score (EXPERIMENTAL) ───────────────────────────────────────
// FLAW 8: async route + no try/catch. crypto.predictRisk doesn't exist.
// The TypeError becomes an unhandled promise rejection — Express 4 doesn't
// catch async rejections. Node 15+ treats unhandled rejections as fatal:
// process exits. Nothing on the happy path calls this route, so it sails
// through code review and detonates in production under load.
app.get('/api/risk/:patientId', async (req, res) => {
  const patient = db.prepare('SELECT * FROM patients WHERE id = ?')
    .get(req.params.patientId);

  const score = crypto.predictRisk(patient); // TypeError → unhandled rejection → crash

  res.json({ patientId: req.params.patientId, riskScore: score });
});


// FLAW 9: No error-handling middleware. An unhandled throw (e.g. FLAW 8)
//         kills the process instead of returning a 500.
// FLAW 9: No /health endpoint for load-balancer or uptime-monitoring checks.


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Northwood Clinic running on http://localhost:${PORT}`);
});
