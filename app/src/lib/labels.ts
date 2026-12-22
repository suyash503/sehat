// Words shown to the user for values stored in the database.
import type { BillCategory, Food, Medicine, RecordKind } from './queries';
import type { IconName } from '../components/ui';

export const FOOD_TEXT: Record<Food, string> = {
  before: 'before food',
  after: 'after food',
  any: 'with or without food',
};

export function timesText(m: Pick<Medicine, 'morning' | 'afternoon' | 'night'>) {
  const t = [m.morning && 'morning', m.afternoon && 'afternoon', m.night && 'night'].filter(Boolean);
  return t.length ? t.join(', ') : 'when needed';
}

export const CATEGORY: Record<BillCategory, { label: string; icon: IconName }> = {
  medicines: { label: 'Medicines', icon: 'medkit-outline' },
  doctor: { label: 'Doctor fee', icon: 'person-outline' },
  tests: { label: 'Tests', icon: 'flask-outline' },
  hospital: { label: 'Hospital', icon: 'business-outline' },
  insurance: { label: 'Insurance', icon: 'shield-checkmark-outline' },
  other: { label: 'Other', icon: 'ellipsis-horizontal' },
};

export const KIND: Record<RecordKind, { label: string; icon: IconName }> = {
  visit: { label: 'Doctor visit', icon: 'person-outline' },
  diagnosis: { label: 'Diagnosis', icon: 'clipboard-outline' },
  test: { label: 'Test report', icon: 'flask-outline' },
  reading: { label: 'Reading', icon: 'pulse-outline' },
  note: { label: 'Note', icon: 'create-outline' },
};
