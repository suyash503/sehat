// The whole database lives on the phone (SQLite). No account, no server:
// medical data never leaves the device unless the user shares a PDF or scans a photo.
import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'sehat.db';
const LATEST_VERSION = 3;

// Runs once when the app opens, before any screen renders (SQLiteProvider onInit).
// PRAGMA user_version stores which schema version this phone already has,
// so future versions can add columns without deleting anyone's data.
export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= LATEST_VERSION) return;

  // A transaction: either every table is created or none is.
  await db.withTransactionAsync(async () => {
    if (version < 1) {
      await db.execAsync(`
        -- One row only: the person this app is for.
        CREATE TABLE profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          name TEXT NOT NULL DEFAULT '',
          birth_year INTEGER,
          blood_group TEXT NOT NULL DEFAULT '',
          allergies TEXT NOT NULL DEFAULT '',
          conditions TEXT NOT NULL DEFAULT '',
          emergency_contact TEXT NOT NULL DEFAULT ''
        );
        INSERT INTO profile (id) VALUES (1);

        -- A doctor's slip. Medicines point back to the slip they came from.
        CREATE TABLE prescriptions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,              -- 'YYYY-MM-DD'
          doctor TEXT NOT NULL DEFAULT '',
          hospital TEXT NOT NULL DEFAULT '',
          reason TEXT NOT NULL DEFAULT '',
          photo TEXT,                      -- file path (phone) or data URL (web)
          notes TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE medicines (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          prescription_id INTEGER REFERENCES prescriptions(id) ON DELETE SET NULL,
          name TEXT NOT NULL,
          dose TEXT NOT NULL DEFAULT '',   -- free text: '500 mg', '1 tablet'
          morning INTEGER NOT NULL DEFAULT 0,   -- 0/1 flags: SQLite has no boolean
          afternoon INTEGER NOT NULL DEFAULT 0,
          night INTEGER NOT NULL DEFAULT 0,
          food TEXT NOT NULL DEFAULT 'after' CHECK (food IN ('before', 'after', 'any')),
          start_date TEXT NOT NULL,
          end_date TEXT,                   -- NULL means 'keep taking'
          notes TEXT NOT NULL DEFAULT ''
        );

        -- One row per dose actually taken. The primary key stops double-ticking.
        CREATE TABLE dose_log (
          medicine_id INTEGER NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
          date TEXT NOT NULL,
          slot TEXT NOT NULL CHECK (slot IN ('morning', 'afternoon', 'night')),
          PRIMARY KEY (medicine_id, date, slot)
        );

        -- Money is stored in paise (whole numbers) so totals never have rounding errors.
        CREATE TABLE bills (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
          category TEXT NOT NULL CHECK (category IN ('medicines', 'doctor', 'tests', 'hospital', 'insurance', 'other')),
          payee TEXT NOT NULL DEFAULT '',
          photo TEXT,
          notes TEXT NOT NULL DEFAULT ''
        );

        -- Everything else in the medical history: visits, diagnoses, test reports, BP/sugar readings.
        CREATE TABLE records (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          kind TEXT NOT NULL CHECK (kind IN ('visit', 'diagnosis', 'test', 'reading', 'note')),
          title TEXT NOT NULL,
          value TEXT NOT NULL DEFAULT '',  -- e.g. '130/85' or '142 mg/dL'
          details TEXT NOT NULL DEFAULT '',
          photo TEXT
        );

        -- The diet plan he writes himself: one row per meal.
        CREATE TABLE meals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,              -- 'Breakfast'
          time TEXT NOT NULL,              -- 'HH:MM', used for ordering
          items TEXT NOT NULL DEFAULT '',  -- one food per line
          days TEXT NOT NULL DEFAULT 'mon,tue,wed,thu,fri,sat,sun',
          notes TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE meal_log (
          meal_id INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
          date TEXT NOT NULL,
          PRIMARY KEY (meal_id, date)
        );

        CREATE INDEX idx_bills_date ON bills(date);
        CREATE INDEX idx_records_date ON records(date);
        CREATE INDEX idx_medicines_prescription ON medicines(prescription_id);
      `);
    }
    if (version < 2) {
      // v2: app settings as key/value pairs (for now only the language).
      await db.execAsync(`
        CREATE TABLE settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);
    }
    if (version < 3) {
      // v3: the values read from a lab report photo, one row per test,
      // belonging to one record (kind 'test') on the history timeline.
      await db.execAsync(`
        CREATE TABLE report_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          record_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
          position INTEGER NOT NULL,
          name TEXT NOT NULL,
          simple_name TEXT NOT NULL DEFAULT '',
          value TEXT NOT NULL,
          unit TEXT NOT NULL DEFAULT '',
          range TEXT NOT NULL DEFAULT '',
          flag TEXT NOT NULL DEFAULT 'unknown' CHECK (flag IN ('low', 'normal', 'high', 'unknown')),
          meaning TEXT NOT NULL DEFAULT ''
        );
        CREATE INDEX idx_report_items_record ON report_items(record_id);
      `);
    }
    await db.execAsync(`PRAGMA user_version = ${LATEST_VERSION}`);
  });
}
