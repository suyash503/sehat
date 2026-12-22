// One saved prescription: its photo, details and the medicines it added.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, confirm, ErrorNote, Field, Group, ListItem, Loading, Muted, Screen, Section } from '../../components/ui';
import { dateIn, timesIn } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import { deletePrescription, getPrescription, medicinesOfPrescription, updatePrescription, type PrescriptionInput } from '../../lib/queries';
import { useData } from '../../lib/useData';

export default function PrescriptionScreen() {
  const { t, lang } = useT();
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

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data || !form) return data && !data.p ? <Screen><ErrorNote message={t.common.deleted} /></Screen> : <Loading />;

  const set = <K extends keyof PrescriptionInput>(k: K, v: PrescriptionInput[K]) => setForm({ ...form, [k]: v });

  async function save() {
    const dErr = checkDate(t, form!.date);
    setDateError(dErr);
    if (dErr) return;
    setSaving(true);
    try {
      await updatePrescription(db, pid, { ...form!, doctor: form!.doctor.trim(), hospital: form!.hospital.trim(), reason: form!.reason.trim(), notes: form!.notes.trim() });
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm(t.prescription.deleteAsk, t.prescription.deleteText, t.common.delete, t.common.cancel)) {
      await deletePrescription(db, pid);
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <PhotoField photo={form.photo} onChange={(p) => set('photo', p?.uri ?? null)} label={t.prescription.photo} />
      </Card>
      <Card>
        <Field label={t.prescription.doctor} value={form.doctor} onChangeText={(v) => set('doctor', v)} />
        <Field label={t.prescription.hospital} value={form.hospital} onChangeText={(v) => set('hospital', v)} />
        <Field label={t.prescription.reason} value={form.reason} onChangeText={(v) => set('reason', v)} />
        <DateField label={t.prescription.dateOnSlip} value={form.date} onChange={(v) => set('date', v)} error={dateError} />
        <Field label={t.common.notes} value={form.notes} onChangeText={(v) => set('notes', v)} multiline />
      </Card>

      <Section title={t.prescription.fromThis} />
      {data.medicines.length === 0 ? (
        <Muted>{t.prescription.none}</Muted>
      ) : (
        <Group>
          {data.medicines.map((m) => (
            <ListItem
              key={m.id}
              icon="medical"
              title={m.dose ? `${m.name}, ${m.dose}` : m.name}
              subtitle={`${timesIn(t, m)}, ${m.end_date ? t.until(dateIn(lang, m.end_date)) : t.ongoing}`}
              onPress={() => router.push(`/medicine/${m.id}`)}
            />
          ))}
        </Group>
      )}
      <Button kind="soft" label={t.prescription.addToThis} icon="add" onPress={() => router.push(`/medicine/new?prescription=${pid}`)} />

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={t.common.saveChanges} icon="checkmark" onPress={save} busy={saving} />
      <Button kind="danger" label={t.prescription.deleteIt} icon="trash-outline" onPress={remove} />
    </Screen>
  );
}
