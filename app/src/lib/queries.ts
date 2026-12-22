// Every read and write the app does, in one file. Values are always passed as
// parameters (?), never pasted into the SQL string, so input can't break a query.
import type { SQLiteDatabase } from 'expo-sqlite';
import { weekdayOf } from './format';

// ---------- types (one per table) ----------

export type Profile = {
  name: string;
  birth_year: number | null;
  blood_group: string;
  allergies: string;
  conditions: string;
  emergency_contact: string;
};

export type Slot = 'morning' | 'afternoon' | 'night';
export const SLOTS: Slot[] = ['morning', 'afternoon', 'night'];
export type Food = 'before' | 'after' | 'any';

export type Medicine = {
  id: number;
  prescription_id: number | null;
  name: string;
  dose: string;
  morning: number;
  afternoon: number;
  night: number;
  food: Food;
  start_date: string;
  end_date: string | null;
  notes: string;
};
export type MedicineInput = Omit<Medicine, 'id'>;

export type Prescription = {
  id: number;
  date: string;
  doctor: string;
  hospital: string;
  reason: string;
  photo: string | null;
  notes: string;
};
export type PrescriptionInput = Omit<Prescription, 'id'>;

export const BILL_CATEGORIES = ['medicines', 'doctor', 'tests', 'hospital', 'insurance', 'other'] as const;
export type BillCategory = (typeof BILL_CATEGORIES)[number];
export type Bill = {
  id: number;
  date: string;
  amount_paise: number;
  category: BillCategory;
  payee: string;
  photo: string | null;
  notes: string;
};
export type BillInput = Omit<Bill, 'id'>;

export const RECORD_KINDS = ['visit', 'diagnosis', 'test', 'reading', 'note'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];
export type HealthRecord = {
  id: number;
  date: string;
  kind: RecordKind;
  title: string;
  value: string;
  details: string;
  photo: string | null;
};
export type RecordInput = Omit<HealthRecord, 'id'>;

export type Meal = {
  id: number;
  name: string;
  time: string;
  items: string;
  days: string;
  notes: string;
};
export type MealInput = Omit<Meal, 'id'>;

// ---------- settings ----------

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  // Insert, or replace the old value if the key is already there.
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

// ---------- profile ----------

export function getProfile(db: SQLiteDatabase) {
  return db.getFirstAsync<Profile>('SELECT * FROM profile WHERE id = 1');
}

export function saveProfile(db: SQLiteDatabase, p: Profile) {
  return db.runAsync(
    `UPDATE profile SET name = ?, birth_year = ?, blood_group = ?, allergies = ?,
       conditions = ?, emergency_contact = ? WHERE id = 1`,
    p.name, p.birth_year, p.blood_group, p.allergies, p.conditions, p.emergency_contact,
  );
}

// ---------- medicines ----------

// "Current" = started on or before the day, and not ended before it.
const CURRENT_ON = `start_date <= ? AND (end_date IS NULL OR end_date >= ?)`;

export function currentMedicines(db: SQLiteDatabase, day: string) {
  return db.getAllAsync<Medicine>(
    `SELECT * FROM medicines WHERE ${CURRENT_ON} ORDER BY name COLLATE NOCASE`, day, day,
  );
}

export function pastMedicines(db: SQLiteDatabase, day: string) {
  return db.getAllAsync<Medicine>(
    `SELECT * FROM medicines WHERE end_date IS NOT NULL AND end_date < ? ORDER BY end_date DESC`, day,
  );
}

export function getMedicine(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Medicine>('SELECT * FROM medicines WHERE id = ?', id);
}

export async function saveMedicine(db: SQLiteDatabase, m: MedicineInput, id?: number) {
  const values = [m.prescription_id, m.name, m.dose, m.morning, m.afternoon, m.night, m.food, m.start_date, m.end_date, m.notes];
  if (id) {
    await db.runAsync(
      `UPDATE medicines SET prescription_id = ?, name = ?, dose = ?, morning = ?, afternoon = ?, night = ?,
         food = ?, start_date = ?, end_date = ?, notes = ? WHERE id = ?`,
      ...values, id,
    );
    return id;
  }
  const res = await db.runAsync(
    `INSERT INTO medicines (prescription_id, name, dose, morning, afternoon, night, food, start_date, end_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...values,
  );
  return res.lastInsertRowId;
}

export function deleteMedicine(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM medicines WHERE id = ?', id);
}

// ---------- doses taken today ----------

export async function dosesTaken(db: SQLiteDatabase, day: string) {
  const rows = await db.getAllAsync<{ medicine_id: number; slot: Slot }>(
    'SELECT medicine_id, slot FROM dose_log WHERE date = ?', day,
  );
  return new Set(rows.map((r) => `${r.medicine_id}:${r.slot}`));
}

export async function setDoseTaken(db: SQLiteDatabase, medicineId: number, day: string, slot: Slot, taken: boolean) {
  if (taken) {
    // OR IGNORE: tapping twice can't create a duplicate (the primary key forbids it).
    await db.runAsync('INSERT OR IGNORE INTO dose_log (medicine_id, date, slot) VALUES (?, ?, ?)', medicineId, day, slot);
  } else {
    await db.runAsync('DELETE FROM dose_log WHERE medicine_id = ? AND date = ? AND slot = ?', medicineId, day, slot);
  }
}

// ---------- prescriptions ----------

export function listPrescriptions(db: SQLiteDatabase) {
  return db.getAllAsync<Prescription & { medicine_count: number }>(
    `SELECT p.*, COUNT(m.id) AS medicine_count
     FROM prescriptions p LEFT JOIN medicines m ON m.prescription_id = p.id
     GROUP BY p.id ORDER BY p.date DESC, p.id DESC`,
  );
}

export function getPrescription(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Prescription>('SELECT * FROM prescriptions WHERE id = ?', id);
}

export function medicinesOfPrescription(db: SQLiteDatabase, id: number) {
  return db.getAllAsync<Medicine>('SELECT * FROM medicines WHERE prescription_id = ? ORDER BY id', id);
}

// Saves the slip and all its medicines together. If any insert fails, the
// transaction rolls everything back, so there's never a half-saved prescription.
export async function savePrescriptionWithMedicines(
  db: SQLiteDatabase,
  p: PrescriptionInput,
  medicines: Omit<MedicineInput, 'prescription_id'>[],
) {
  let prescriptionId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO prescriptions (date, doctor, hospital, reason, photo, notes) VALUES (?, ?, ?, ?, ?, ?)`,
      p.date, p.doctor, p.hospital, p.reason, p.photo, p.notes,
    );
    prescriptionId = res.lastInsertRowId;
    for (const m of medicines) {
      await saveMedicine(db, { ...m, prescription_id: prescriptionId });
    }
  });
  return prescriptionId;
}

export function updatePrescription(db: SQLiteDatabase, id: number, p: PrescriptionInput) {
  return db.runAsync(
    `UPDATE prescriptions SET date = ?, doctor = ?, hospital = ?, reason = ?, photo = ?, notes = ? WHERE id = ?`,
    p.date, p.doctor, p.hospital, p.reason, p.photo, p.notes, id,
  );
}

export function deletePrescription(db: SQLiteDatabase, id: number) {
  // Its medicines stay (prescription_id becomes NULL via ON DELETE SET NULL).
  return db.runAsync('DELETE FROM prescriptions WHERE id = ?', id);
}

// ---------- bills ----------

export function listBills(db: SQLiteDatabase) {
  return db.getAllAsync<Bill>('SELECT * FROM bills ORDER BY date DESC, id DESC');
}

export function getBill(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Bill>('SELECT * FROM bills WHERE id = ?', id);
}

export async function saveBill(db: SQLiteDatabase, b: BillInput, id?: number) {
  const values = [b.date, b.amount_paise, b.category, b.payee, b.photo, b.notes];
  if (id) {
    await db.runAsync(
      'UPDATE bills SET date = ?, amount_paise = ?, category = ?, payee = ?, photo = ?, notes = ? WHERE id = ?',
      ...values, id,
    );
    return id;
  }
  const res = await db.runAsync(
    'INSERT INTO bills (date, amount_paise, category, payee, photo, notes) VALUES (?, ?, ?, ?, ?, ?)',
    ...values,
  );
  return res.lastInsertRowId;
}

export function deleteBill(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM bills WHERE id = ?', id);
}

// Totals per category between two dates (the financial-year summary).
export function billTotalsByCategory(db: SQLiteDatabase, from: string, to: string) {
  return db.getAllAsync<{ category: BillCategory; total: number; count: number }>(
    `SELECT category, SUM(amount_paise) AS total, COUNT(*) AS count
     FROM bills WHERE date BETWEEN ? AND ?
     GROUP BY category ORDER BY total DESC`,
    from, to,
  );
}

// Totals per month, newest first. strftime('%Y-%m', date) turns '2026-12-22' into '2026-12'.
export function billTotalsByMonth(db: SQLiteDatabase, limit = 12) {
  return db.getAllAsync<{ month: string; total: number }>(
    `SELECT strftime('%Y-%m', date) AS month, SUM(amount_paise) AS total
     FROM bills GROUP BY month ORDER BY month DESC LIMIT ?`,
    limit,
  );
}

// ---------- history records ----------

export function getRecord(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<HealthRecord>('SELECT * FROM records WHERE id = ?', id);
}

export async function saveRecord(db: SQLiteDatabase, r: RecordInput, id?: number) {
  const values = [r.date, r.kind, r.title, r.value, r.details, r.photo];
  if (id) {
    await db.runAsync(
      'UPDATE records SET date = ?, kind = ?, title = ?, value = ?, details = ?, photo = ? WHERE id = ?',
      ...values, id,
    );
    return id;
  }
  const res = await db.runAsync(
    'INSERT INTO records (date, kind, title, value, details, photo) VALUES (?, ?, ?, ?, ?, ?)',
    ...values,
  );
  return res.lastInsertRowId;
}

// ---------- lab reports ----------

export type ReportFlag = 'low' | 'normal' | 'high' | 'unknown';
export type ReportItemInput = {
  name: string;
  simple_name: string;
  value: string;
  unit: string;
  range: string;
  flag: ReportFlag;
  meaning: string;
};
export type ReportItem = ReportItemInput & { id: number; record_id: number; position: number };

// The record and all its values are saved together, or not at all.
export async function saveReport(db: SQLiteDatabase, r: RecordInput, items: ReportItemInput[]) {
  let id = 0;
  await db.withTransactionAsync(async () => {
    id = await saveRecord(db, r);
    for (const [i, t] of items.entries()) {
      await db.runAsync(
        'INSERT INTO report_items (record_id, position, name, simple_name, value, unit, range, flag, meaning) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id, i, t.name, t.simple_name, t.value, t.unit, t.range, t.flag, t.meaning,
      );
    }
  });
  return id;
}

export function reportItems(db: SQLiteDatabase, recordId: number) {
  return db.getAllAsync<ReportItem>('SELECT * FROM report_items WHERE record_id = ? ORDER BY position', recordId);
}

export function deleteRecord(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM records WHERE id = ?', id);
}

export function recentReadings(db: SQLiteDatabase, limit = 6) {
  return db.getAllAsync<HealthRecord>(
    `SELECT * FROM records WHERE kind = 'reading' ORDER BY date DESC, id DESC LIMIT ?`, limit,
  );
}

export function recordsOfKind(db: SQLiteDatabase, kind: RecordKind, limit = 10) {
  return db.getAllAsync<HealthRecord>(
    'SELECT * FROM records WHERE kind = ? ORDER BY date DESC, id DESC LIMIT ?', kind, limit,
  );
}

// The medical-history timeline: prescriptions, bills and records merged into
// one list with UNION ALL, each row tagged with where it came from.
export type TimelineItem = {
  source: 'prescription' | 'bill' | 'record';
  id: number;
  date: string;
  kind: string;
  title: string;
  detail: string;
  amount_paise: number | null;
};

export function timeline(db: SQLiteDatabase, limit = 200) {
  return db.getAllAsync<TimelineItem>(
    `SELECT 'prescription' AS source, id, date, 'prescription' AS kind,
            doctor AS title, -- the screen adds the words, in the chosen language
            reason AS detail, NULL AS amount_paise
       FROM prescriptions
     UNION ALL
     SELECT 'bill', id, date, category, payee, notes, amount_paise
       FROM bills
     UNION ALL
     SELECT 'record', id, date, kind, title, CASE WHEN value <> '' THEN value ELSE details END, NULL
       FROM records
     ORDER BY date DESC, source, id DESC
     LIMIT ?`,
    limit,
  );
}

// ---------- diet plan ----------

export function listMeals(db: SQLiteDatabase) {
  return db.getAllAsync<Meal>('SELECT * FROM meals ORDER BY time, id');
}

export async function mealsForDay(db: SQLiteDatabase, day: string) {
  const weekday = weekdayOf(day);
  const all = await listMeals(db);
  return all.filter((m) => m.days.split(',').includes(weekday));
}

export function getMeal(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Meal>('SELECT * FROM meals WHERE id = ?', id);
}

export async function saveMeal(db: SQLiteDatabase, m: MealInput, id?: number) {
  const values = [m.name, m.time, m.items, m.days, m.notes];
  if (id) {
    await db.runAsync('UPDATE meals SET name = ?, time = ?, items = ?, days = ?, notes = ? WHERE id = ?', ...values, id);
    return id;
  }
  const res = await db.runAsync('INSERT INTO meals (name, time, items, days, notes) VALUES (?, ?, ?, ?, ?)', ...values);
  return res.lastInsertRowId;
}

export function deleteMeal(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM meals WHERE id = ?', id);
}

export async function mealsEaten(db: SQLiteDatabase, day: string) {
  const rows = await db.getAllAsync<{ meal_id: number }>('SELECT meal_id FROM meal_log WHERE date = ?', day);
  return new Set(rows.map((r) => r.meal_id));
}

export async function setMealEaten(db: SQLiteDatabase, mealId: number, day: string, eaten: boolean) {
  if (eaten) {
    await db.runAsync('INSERT OR IGNORE INTO meal_log (meal_id, date) VALUES (?, ?)', mealId, day);
  } else {
    await db.runAsync('DELETE FROM meal_log WHERE meal_id = ? AND date = ?', mealId, day);
  }
}
