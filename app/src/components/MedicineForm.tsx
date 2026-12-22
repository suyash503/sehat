// The fields for one medicine. Used on the single-medicine screen and, several
// times over, on the new-prescription screen. The parent owns the data.
import { StyleSheet, View } from 'react-native';
import { addDays, isoDate, isValidIso } from '../lib/format';
import type { Dict } from '../lib/i18n';
import { useT } from '../lib/lang';
import type { Food, MedicineInput } from '../lib/queries';
import { space } from '../lib/theme';
import { checkDate, DateField } from './fields';
import { Button, Choice, Field, Muted, Row } from './ui';

export type MedicineDraft = Omit<MedicineInput, 'prescription_id' | 'end_date'> & { end_date: string };
export type MedicineErrors = Partial<Record<'name' | 'times' | 'start_date' | 'end_date', string | null>>;

export function emptyMedicine(start = isoDate()): MedicineDraft {
  return { name: '', dose: '', morning: 1, afternoon: 0, night: 0, food: 'after', start_date: start, end_date: '', notes: '' };
}

export function validateMedicine(t: Dict, m: MedicineDraft): MedicineErrors {
  const e: MedicineErrors = {
    name: m.name.trim() ? null : t.medicineForm.nameError,
    start_date: checkDate(t, m.start_date),
    end_date: checkDate(t, m.end_date, true),
  };
  if (!e.start_date && !e.end_date && m.end_date && m.end_date < m.start_date) {
    e.end_date = t.medicineForm.endBeforeStart;
  }
  return e;
}

export const hasErrors = (e: MedicineErrors) => Object.values(e).some(Boolean);

// Turns the draft into what the database stores (empty end date -> NULL).
export function toMedicineInput(m: MedicineDraft) {
  return { ...m, name: m.name.trim(), dose: m.dose.trim(), notes: m.notes.trim(), end_date: m.end_date || null };
}

const DURATIONS = [5, 7, 10, 15, 30];
const SLOTS = ['morning', 'afternoon', 'night'] as const;
const FOODS: Food[] = ['before', 'after', 'any'];

export function MedicineForm({
  value,
  onChange,
  errors = {},
}: {
  value: MedicineDraft;
  onChange: (m: MedicineDraft) => void;
  errors?: MedicineErrors;
}) {
  const { t } = useT();
  const set = <K extends keyof MedicineDraft>(key: K, v: MedicineDraft[K]) => onChange({ ...value, [key]: v });
  const times = SLOTS.filter((s) => value[s] === 1);

  return (
    <View style={styles.gap}>
      <Field label={t.medicineForm.name} value={value.name} onChangeText={(v) => set('name', v)} placeholder="Metformin" error={errors.name} />
      <Field label={t.medicineForm.dose} value={value.dose} onChangeText={(v) => set('dose', v)} placeholder="500 mg" />
      <Choice
        label={t.medicineForm.when}
        multi
        options={SLOTS.map((s) => ({ value: s, label: t.slot[s] }))}
        value={times}
        onChange={(next) =>
          onChange({
            ...value,
            morning: next.includes('morning') ? 1 : 0,
            afternoon: next.includes('afternoon') ? 1 : 0,
            night: next.includes('night') ? 1 : 0,
          })
        }
      />
      {times.length === 0 ? <Muted>{t.medicineForm.noTime}</Muted> : null}
      <Choice<Food>
        label={t.medicineForm.food}
        options={FOODS.map((f) => ({ value: f, label: t.foodChoice[f] }))}
        value={[value.food]}
        onChange={(v) => set('food', v[0])}
      />
      <DateField label={t.medicineForm.start} value={value.start_date} onChange={(v) => set('start_date', v)} error={errors.start_date} />
      <DateField label={t.medicineForm.lastDay} value={value.end_date} onChange={(v) => set('end_date', v)} error={errors.end_date} allowEmpty />
      {isValidIso(value.start_date) ? (
        <View style={styles.small}>
          <Muted>{t.medicineForm.howLong}</Muted>
          <Row>
            {DURATIONS.map((d) => (
              <Button key={d} small kind="soft" label={t.medicineForm.days(d)} onPress={() => set('end_date', addDays(value.start_date, d - 1))} />
            ))}
          </Row>
        </View>
      ) : null}
      <Field label={t.common.notes} value={value.notes} onChangeText={(v) => set('notes', v)} placeholder={t.medicineForm.notesHint} multiline />
    </View>
  );
}

const styles = StyleSheet.create({ gap: { gap: space.lg }, small: { gap: space.sm } });
