// The fields for one medicine. Used on the single-medicine screen and, several
// times over, on the new-prescription screen. The parent owns the data.
import { View, StyleSheet } from 'react-native';
import { addDays, isoDate, isValidIso } from '../lib/format';
import type { Food, MedicineInput } from '../lib/queries';
import { space } from '../lib/theme';
import { checkDate, DateField } from './fields';
import { Button, Choice, Field, Muted, Row } from './ui';

export type MedicineDraft = Omit<MedicineInput, 'prescription_id' | 'end_date'> & { end_date: string };
export type MedicineErrors = Partial<Record<'name' | 'times' | 'start_date' | 'end_date', string | null>>;

export function emptyMedicine(start = isoDate()): MedicineDraft {
  return { name: '', dose: '', morning: 1, afternoon: 0, night: 0, food: 'after', start_date: start, end_date: '', notes: '' };
}

export function validateMedicine(m: MedicineDraft): MedicineErrors {
  const e: MedicineErrors = {
    name: m.name.trim() ? null : 'Enter the medicine name.',
    start_date: checkDate(m.start_date),
    end_date: checkDate(m.end_date, true),
  };
  if (!e.start_date && !e.end_date && m.end_date && m.end_date < m.start_date) {
    e.end_date = 'The end date is before the start date.';
  }
  return e;
}

export const hasErrors = (e: MedicineErrors) => Object.values(e).some(Boolean);

// Turns the draft into what the database stores (empty end date -> NULL).
export function toMedicineInput(m: MedicineDraft) {
  return { ...m, name: m.name.trim(), dose: m.dose.trim(), notes: m.notes.trim(), end_date: m.end_date || null };
}

const DURATIONS = [5, 7, 10, 15, 30];

export function MedicineForm({
  value,
  onChange,
  errors = {},
}: {
  value: MedicineDraft;
  onChange: (m: MedicineDraft) => void;
  errors?: MedicineErrors;
}) {
  const set = <K extends keyof MedicineDraft>(key: K, v: MedicineDraft[K]) => onChange({ ...value, [key]: v });
  const times = (['morning', 'afternoon', 'night'] as const).filter((t) => value[t] === 1);

  return (
    <View style={styles.gap}>
      <Field label="Medicine name" value={value.name} onChangeText={(v) => set('name', v)} placeholder="Metformin" error={errors.name} />
      <Field label="Dose" value={value.dose} onChangeText={(v) => set('dose', v)} placeholder="500 mg, 1 tablet" mono />
      <Choice
        label="When to take it"
        multi
        options={[
          { value: 'morning', label: 'Morning' },
          { value: 'afternoon', label: 'Afternoon' },
          { value: 'night', label: 'Night' },
        ]}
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
      {times.length === 0 ? <Muted>{'No time chosen: it will be listed as “when needed” and won’t appear on Today.'}</Muted> : null}
      <Choice<Food>
        label="Food"
        options={[
          { value: 'before', label: 'Before food' },
          { value: 'after', label: 'After food' },
          { value: 'any', label: "Doesn't matter" },
        ]}
        value={[value.food]}
        onChange={(v) => set('food', v[0])}
      />
      <DateField label="Start date" value={value.start_date} onChange={(v) => set('start_date', v)} error={errors.start_date} />
      <DateField label="Last day" value={value.end_date} onChange={(v) => set('end_date', v)} error={errors.end_date} allowEmpty />
      {isValidIso(value.start_date) ? (
        <>
          <Muted>Or choose how long</Muted>
          <Row>
            {DURATIONS.map((d) => (
              <Button
                key={d}
                kind="secondary"
                label={d === 30 ? '1 month' : `${d} days`}
                onPress={() => set('end_date', addDays(value.start_date, d - 1))}
              />
            ))}
          </Row>
        </>
      ) : null}
      <Field label="Notes" value={value.notes} onChangeText={(v) => set('notes', v)} placeholder="Half tablet if sugar is low" multiline />
    </View>
  );
}

const styles = StyleSheet.create({ gap: { gap: space.lg } });
