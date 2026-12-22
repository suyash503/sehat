// Add or edit one medicine. Route: /medicine/new, /medicine/new?prescription=3, /medicine/9
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import {
  emptyMedicine,
  hasErrors,
  MedicineForm,
  toMedicineInput,
  validateMedicine,
  type MedicineDraft,
  type MedicineErrors,
} from '../../components/MedicineForm';
import { Button, Card, confirm, ErrorNote, Heading, Loading, Muted, Screen } from '../../components/ui';
import { addDays, isoDate } from '../../lib/format';
import { deleteMedicine, getMedicine, saveMedicine } from '../../lib/queries';

export default function MedicineScreen() {
  const { id, prescription } = useLocalSearchParams<{ id: string; prescription?: string }>();
  const isNew = id === 'new';
  const db = useSQLiteContext();

  const [draft, setDraft] = useState<MedicineDraft | null>(isNew ? emptyMedicine() : null);
  const [prescriptionId, setPrescriptionId] = useState<number | null>(prescription ? Number(prescription) : null);
  const [errors, setErrors] = useState<MedicineErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    getMedicine(db, Number(id)).then((m) => {
      if (!m) return;
      const { id: _id, prescription_id, ...rest } = m;
      setPrescriptionId(prescription_id);
      setDraft({ ...rest, end_date: m.end_date ?? '' });
    });
  }, [db, id, isNew]);

  if (!draft) return <Loading />;

  const today = isoDate();
  const stopped = !!draft.end_date && draft.end_date < today;

  async function save(next = draft!) {
    const e = validateMedicine(next);
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveMedicine(db, { ...toMedicineInput(next), prescription_id: prescriptionId }, isNew ? undefined : Number(id));
      goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the medicine.');
      setSaving(false);
    }
  }

  // Stopping keeps the medicine in his history (a new doctor will ask what he took).
  async function stop() {
    if (await confirm('Stop this medicine?', 'It moves to "Stopped" and stays in his history.', 'Stop')) {
      const next = { ...draft!, end_date: addDays(today, -1) < draft!.start_date ? draft!.start_date : addDays(today, -1) };
      setDraft(next);
      save(next);
    }
  }

  async function remove() {
    if (await confirm('Delete this medicine?', 'It will be removed completely, including the doses ticked. To keep it in his history, use Stop instead.')) {
      await deleteMedicine(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <MedicineForm value={draft} onChange={setDraft} errors={errors} />
      </Card>
      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? 'Save medicine' : 'Save changes'} icon="checkmark" onPress={() => save()} busy={saving} />
      {!isNew ? (
        <>
          <Heading>Stop or remove</Heading>
          {!stopped ? <Button kind="secondary" label="Stop taking it" icon="pause-circle-outline" onPress={stop} /> : <Muted>This medicine has been stopped.</Muted>}
          <Button kind="danger" label="Delete medicine" icon="trash-outline" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
