'use strict';
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'clinic.db');
const db = new DatabaseSync(DB_PATH);

// FLAW 6: Tables are created with no indexes on patients.name or
// appointments.patient_id. Full-table scans are invisible at 12 rows;
// catastrophic after seed:big populates 1 000 000 rows.
db.exec(`
  DROP TABLE IF EXISTS appointments;
  DROP TABLE IF EXISTS patients;

  CREATE TABLE patients (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL,
    dob   TEXT NOT NULL,
    phone TEXT
  );

  CREATE TABLE appointments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL,
    time       TEXT NOT NULL,
    reason     TEXT
  );
`);

const PATIENTS = [
  { name: 'Alice Chen',      dob: '1985-03-12', phone: '555-0101' },
  { name: 'Bob Martinez',    dob: '1979-07-24', phone: '555-0102' },
  { name: 'Carol White',     dob: '1992-11-08', phone: '555-0103' },
  { name: 'David Kim',       dob: '1968-05-30', phone: '555-0104' },
  { name: 'Elena Patel',     dob: '1995-02-14', phone: '555-0105' },
  { name: 'Frank Thompson',  dob: '1973-09-19', phone: '555-0106' },
  { name: 'Grace Liu',       dob: '2001-12-03', phone: '555-0107' },
  { name: 'Henry Brown',     dob: '1961-08-27', phone: '555-0108' },
  { name: 'Irene Okonkwo',   dob: '1988-04-16', phone: '555-0109' },
  { name: 'James Walsh',     dob: '1955-01-07', phone: '555-0110' },
  { name: 'Karen Singh',     dob: '1983-06-22', phone: '555-0111' },
  { name: 'Luis Ferreira',   dob: '1997-10-11', phone: '555-0112' },
];

const REASONS = [
  'Annual checkup',
  'Follow-up visit',
  'New patient consultation',
  'Lab results review',
  'Blood pressure monitoring',
  'Prescription renewal',
  'Physical therapy consult',
  'Post-op follow-up',
  'Flu symptoms',
  'Back pain evaluation',
  'Preventive screening',
  'Diabetes management',
];

const insertPatient = db.prepare(
  'INSERT INTO patients (name, dob, phone) VALUES (@name, @dob, @phone)'
);
const insertAppt = db.prepare(
  'INSERT INTO appointments (patient_id, time, reason) VALUES (@patient_id, @time, @reason)'
);

const BIG = process.argv.includes('--big');

if (!BIG) {
  // ── Small seed: 12 patients, 12 appointments, all today ───────────────────
  const today = new Date().toISOString().slice(0, 10); // UTC date
  const times = [
    '08:00', '08:45', '09:30', '10:15', '11:00', '11:45',
    '13:00', '13:45', '14:30', '15:15', '16:00', '16:45',
  ];

  for (const p of PATIENTS) {
    insertPatient.run(p);
  }
  for (let i = 0; i < PATIENTS.length; i++) {
    insertAppt.run({
      patient_id: i + 1,
      time: `${today} ${times[i]}`,
      reason: REASONS[i],
    });
  }

  console.log(`Seeded ${PATIENTS.length} patients and ${PATIENTS.length} appointments for ${today}.`);

} else {
  // ── Big seed: 1 000 000 appointments across the past year ─────────────────
  // Uses a transaction so SQLite batches all inserts — typically < 10 seconds.
  console.log('Seeding 1 000 000 appointments (wrap your hands, this takes a moment)…');

  for (const p of PATIENTS) {
    insertPatient.run(p);
  }

  const MS_PER_MINUTE    = 60_000;
  const MINUTES_PER_YEAR = 525_600;
  const start = new Date(Date.now() - MINUTES_PER_YEAR * MS_PER_MINUTE);

  db.exec('BEGIN');
  try {
    for (let i = 0; i < 1_000_000; i++) {
      const offsetMinutes = Math.floor((i / 1_000_000) * MINUTES_PER_YEAR);
      const apptDate = new Date(start.getTime() + offsetMinutes * MS_PER_MINUTE);
      insertAppt.run({
        patient_id: (i % PATIENTS.length) + 1,
        time: apptDate.toISOString().replace('T', ' ').slice(0, 16),
        reason: REASONS[i % REASONS.length],
      });
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  console.log('Done. 1 000 000 appointments seeded.');
}
