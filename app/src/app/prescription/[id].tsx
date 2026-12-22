// One saved prescription: its photo, details and the medicines it added.
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, confirm, ErrorNote, Field, Heading, ListItem, Loading, Muted, Screen } from '../../components/ui';
import { niceDate } from '../../lib/format';
import { timesText } from '../../lib/labels';
import { deletePrescription, getPrescription, medicinesOfPrescription, updatePrescription, type PrescriptionInput } from '../../lib/queries';
import { useData } from '../../lib/useData';

export default function PrescriptionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = Number(id);
  const [form, setForm] = useState<PrescriptionInput | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { db, data, error } = useData(async (db) => {
    const [p, medicines] = await Promise.all([getPrescription(db, pid), medicinesOfPrescription(db, pid)]);
    if (p && !form) {
      const { id: _id, ...rest } = p;
      setForm(rest);
    }
    return { p, medicines };
  });

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data || !form) return data && !data.p ? <Screen><ErrorNote message="This prescription was deleted." /></Screen> : <Loading />;

  const set = <K extends keyof PrescriptionInput>(k: K, v: PrescriptionInput[K]) => setForm({ ...form, [k]: v });

  async function save() {
    const dErr = checkDate(form!.date);
    setDateError(dErr);
    if (dErr) return;
    setSaving(true);
    try {
      await updatePrescription(db, pid, { ...form!, doctor: form!.doctor.trim(), hospital: form!.hospital.trim(), reason: form!.reason.trim(), notes: form!.notes.trim() });
      goBack();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save.');
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm('Delete this prescription?', 'Its medicines stay in the list; only the slip and its photo are removed.')) {
      await deletePrescription(db, pid);
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <PhotoField photo={form.photo} onChange={(p) => set('photo', p?.uri ?? null)} label="Prescription photo" />
      </Card>
      <Card>
        <Field label="Doctor" value={form.doctor} onChangeText={(v) => set('doctor', v)} />
        <Field label="Hospital or clinic" value={form.hospital} onChangeText={(v) => set('hospital', v)} />
        <Field label="For what" value={form.reason} onChangeText={(v) => set('reason', v)} />
        <DateField label="Date on the slip" value={form.date} onChange={(v) => set('date', v)} error={dateError} />
        <Field label="Notes" value={form.notes} onChangeText={(v) => set('notes', v)} multiline />
      </Card>

      <Heading>Medicines from this slip</Heading>
      {data.medicines.length === 0 ? <Muted>None yet.</Muted> : null}
      {data.medicines.map((m) => (
        <ListItem
          key={m.id}
          icon="medical-outline"
          title={m.dose ? `${m.name}  ${m.dose}` : m.name}
          subtitle={timesText(m) + (m.end_date ? `, until ${niceDate(m.end_date)}` : ', ongoing')}
          onPress={() => router.push(`/medicine/${m.id}`)}
        />
      ))}
      <Button kind="secondary" label="Add a medicine to this slip" icon="add" onPress={() => router.push(`/medicine/new?prescription=${pid}`)} />

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label="Save changes" icon="checkmark" onPress={save} busy={saving} />
      <Button kind="danger" label="Delete prescription" icon="trash-outline" onPress={remove} />
    </Screen>
  );
}
