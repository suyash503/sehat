// New prescription: photo -> (optional) AI reads it -> he checks every field ->
// save the slip and all its medicines in one transaction.
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import {
  emptyMedicine,
  hasErrors,
  MedicineForm,
  toMedicineInput,
  validateMedicine,
  type MedicineDraft,
  type MedicineErrors,
} from '../../components/MedicineForm';
import { Body, Button, Card, confirm, ErrorNote, Field, Heading, Muted, Row, Screen } from '../../components/ui';
import { addDays, isoDate, isValidIso } from '../../lib/format';
import type { PickedPhoto } from '../../lib/photos';
import { savePrescriptionWithMedicines } from '../../lib/queries';
import { scanAvailable, scanPrescription } from '../../lib/scan';
import { color } from '../../lib/theme';

export default function NewPrescriptionScreen() {
  const db = useSQLiteContext();
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [date, setDate] = useState(isoDate());
  const [doctor, setDoctor] = useState('');
  const [hospital, setHospital] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [medicines, setMedicines] = useState<MedicineDraft[]>([emptyMedicine()]);
  const [medErrors, setMedErrors] = useState<MedicineErrors[]>([]);
  const [dateError, setDateError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState<{ ok: boolean; text: string; unclear?: string[] } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function readPhoto() {
    if (!photo?.base64) return;
    setScanning(true);
    setScanNote(null);
    try {
      const r = await scanPrescription(photo.base64);
      const start = r.date && isValidIso(r.date) ? r.date : date;
      if (r.doctor) setDoctor(r.doctor);
      if (r.hospital) setHospital(r.hospital);
      if (r.reason) setReason(r.reason);
      setDate(start);
      if (r.medicines.length) {
        setMedicines(
          r.medicines.map((m) => ({
            ...emptyMedicine(start),
            name: m.name,
            dose: m.dose,
            morning: m.morning ? 1 : 0,
            afternoon: m.afternoon ? 1 : 0,
            night: m.night ? 1 : 0,
            food: m.food,
            end_date: m.days ? addDays(start, m.days - 1) : '',
          })),
        );
        setMedErrors([]);
      }
      setScanNote({
        ok: true,
        text: `Found ${r.medicines.length} medicine${r.medicines.length === 1 ? '' : 's'}. Check each one against the slip before saving.`,
        unclear: r.unclear,
      });
    } catch (e) {
      setScanNote({ ok: false, text: e instanceof Error ? e.message : 'Could not read the photo.' });
    } finally {
      setScanning(false);
    }
  }

  function updateMedicine(i: number, m: MedicineDraft) {
    setMedicines(medicines.map((old, j) => (j === i ? m : old)));
    // Once a medicine has been flagged, re-check it as he types so red marks clear when fixed.
    if (medErrors[i]) setMedErrors(medErrors.map((e, j) => (j === i ? validateMedicine(m) : e)));
  }

  async function removeMedicine(i: number) {
    if (medicines[i].name && !(await confirm('Remove this medicine?', `${medicines[i].name} will not be saved.`, 'Remove'))) return;
    setMedicines(medicines.filter((_, j) => j !== i));
    setMedErrors(medErrors.filter((_, j) => j !== i));
  }

  async function save() {
    const dErr = checkDate(date);
    const mErrs = medicines.map(validateMedicine);
    setDateError(dErr);
    setMedErrors(mErrs);
    if (dErr || mErrs.some(hasErrors)) {
      setSaveError('Some fields need fixing. They are marked in red.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await savePrescriptionWithMedicines(
        db,
        { date, doctor: doctor.trim(), hospital: hospital.trim(), reason: reason.trim(), notes: notes.trim(), photo: photo?.uri ?? null },
        medicines.map(toMedicineInput),
      );
      goBack();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save. Nothing was saved, so you can try again.');
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Heading>Photo of the slip</Heading>
        <PhotoField photo={photo?.uri ?? null} onChange={setPhoto} label="Prescription photo" />
        {photo && scanAvailable ? (
          <Button label="Read it for me" icon="scan-outline" onPress={readPhoto} busy={scanning} disabled={!photo.base64} />
        ) : null}
        {!scanAvailable ? <Muted>Automatic reading is off. Type the details below.</Muted> : null}
        {scanNote ? (
          scanNote.ok ? (
            <View accessibilityLiveRegion="polite" aria-live="polite">
            <Card tint={color.paper2}>
              <Body>{scanNote.text}</Body>
              {scanNote.unclear?.length ? <Muted>{"Couldn't read clearly: " + scanNote.unclear.join('; ')}</Muted> : null}
            </Card>
            </View>
          ) : (
            <ErrorNote message={scanNote.text} />
          )
        ) : null}
      </Card>

      <Card>
        <Heading>Details</Heading>
        <Field label="Doctor" value={doctor} onChangeText={setDoctor} placeholder="Dr. Sharma" />
        <Field label="Hospital or clinic" value={hospital} onChangeText={setHospital} placeholder="City Hospital" />
        <Field label="For what" value={reason} onChangeText={setReason} placeholder="Sugar checkup" />
        <DateField label="Date on the slip" value={date} onChange={setDate} error={dateError} />
      </Card>

      {medicines.map((m, i) => (
        <Card key={i}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Heading>Medicine {i + 1}</Heading>
            <Button kind="quiet" label="Remove" icon="close" onPress={() => removeMedicine(i)} />
          </Row>
          <MedicineForm value={m} onChange={(next) => updateMedicine(i, next)} errors={medErrors[i]} />
        </Card>
      ))}
      <Button kind="secondary" label="Add another medicine" icon="add" onPress={() => setMedicines([...medicines, emptyMedicine(date)])} />

      <Card>
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Next visit in 3 months" />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label="Save prescription" icon="checkmark" onPress={save} busy={saving} />
    </Screen>
  );
}
