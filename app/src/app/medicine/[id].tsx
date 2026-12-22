// Add or edit one medicine. Route: /medicine/new, /medicine/new?prescription=3, /medicine/9
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { emptyMedicine, hasErrors, MedicineForm, toMedicineInput, validateMedicine, type MedicineDraft, type MedicineErrors } from '../../components/MedicineForm';
import { Button, Card, confirm, ErrorNote, Loading, Muted, Screen, Section } from '../../components/ui';
import { addDays, isoDate } from '../../lib/format';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import { deleteMedicine, getMedicine, saveMedicine } from '../../lib/queries';

export default function MedicineScreen() {
  const { t } = useT();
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
    const e = validateMedicine(t, next);
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveMedicine(db, { ...toMedicineInput(next), prescription_id: prescriptionId }, isNew ? undefined : Number(id));
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  // Stopping keeps the medicine in his records (a new doctor will ask what he took).
  async function stop() {
    if (await confirm(t.medicineForm.stopAsk, t.medicineForm.stopText, t.medicineForm.stopOk, t.common.cancel)) {
      const yesterday = addDays(today, -1);
      const next = { ...draft!, end_date: yesterday < draft!.start_date ? draft!.start_date : yesterday };
      setDraft(next);
      save(next);
    }
  }

  async function remove() {
    if (await confirm(t.medicineForm.deleteAsk, t.medicineForm.deleteText, t.common.delete, t.common.cancel)) {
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
      <Button label={isNew ? t.medicineForm.saveMedicine : t.common.saveChanges} icon="checkmark" onPress={() => save()} busy={saving} />
      {!isNew ? (
        <>
          <Section title={t.medicineForm.stopTitle} />
          {!stopped ? <Button kind="soft" label={t.medicineForm.stop} icon="pause-circle-outline" onPress={stop} /> : <Muted>{t.medicineForm.isStopped}</Muted>}
          <Button kind="danger" label={t.medicineForm.deleteMedicine} icon="trash-outline" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
