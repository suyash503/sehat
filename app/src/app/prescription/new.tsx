// New prescription: photo -> (optional) AI reads it -> he checks every field ->
// save the prescription and all its medicines in one transaction.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { emptyMedicine, hasErrors, MedicineForm, toMedicineInput, validateMedicine, type MedicineDraft, type MedicineErrors } from '../../components/MedicineForm';
import { Body, Button, Card, confirm, ErrorNote, Field, Heading, Muted, Screen } from '../../components/ui';
import { addDays, isoDate, isValidIso } from '../../lib/format';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import type { PickedPhoto } from '../../lib/photos';
import { savePrescriptionWithMedicines } from '../../lib/queries';
import { scanAvailable, scanPrescription, ScanError } from '../../lib/scan';
import { color, space } from '../../lib/theme';

export default function NewPrescriptionScreen() {
  const { t } = useT();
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
      setScanNote({ ok: true, text: t.prescription.found(r.medicines.length), unclear: r.unclear });
    } catch (e) {
      setScanNote({ ok: false, text: t.scanError[e instanceof ScanError ? e.code : 'failed'] });
    } finally {
      setScanning(false);
    }
  }

  function updateMedicine(i: number, m: MedicineDraft) {
    setMedicines(medicines.map((old, j) => (j === i ? m : old)));
    // Once a medicine has been flagged, re-check it as he types so red marks clear when fixed.
    if (medErrors[i]) setMedErrors(medErrors.map((e, j) => (j === i ? validateMedicine(t, m) : e)));
  }

  async function removeMedicine(i: number) {
    const name = medicines[i].name;
    if (name && !(await confirm(t.prescription.removeAsk, t.prescription.removeText(name), t.common.remove, t.common.cancel))) return;
    setMedicines(medicines.filter((_, j) => j !== i));
    setMedErrors(medErrors.filter((_, j) => j !== i));
  }

  async function save() {
    const dErr = checkDate(t, date);
    const mErrs = medicines.map((m) => validateMedicine(t, m));
    setDateError(dErr);
    setMedErrors(mErrs);
    if (dErr || mErrs.some(hasErrors)) {
      setSaveError(t.common.needsFixing);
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
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Heading>{t.prescription.photo}</Heading>
        <PhotoField photo={photo?.uri ?? null} onChange={setPhoto} label={t.prescription.photo} />
        {photo && scanAvailable ? (
          <Button label={t.prescription.readIt} icon="scan-outline" onPress={readPhoto} busy={scanning} disabled={!photo.base64} />
        ) : null}
        {photo && !scanAvailable ? <Muted>{t.prescription.scanOff}</Muted> : null}
        {scanNote ? (
          <View accessibilityLiveRegion="polite" aria-live="polite">
            {scanNote.ok ? (
              <Card tint={color.accentSoft}>
                <Body>{scanNote.text}</Body>
                {scanNote.unclear?.length ? <Muted>{t.prescription.unclear + scanNote.unclear.join('; ')}</Muted> : null}
              </Card>
            ) : (
              <ErrorNote message={scanNote.text} />
            )}
          </View>
        ) : null}
      </Card>

      <Card>
        <Heading>{t.prescription.details}</Heading>
        <Field label={t.prescription.doctor} value={doctor} onChangeText={setDoctor} placeholder="Dr. Sharma" />
        <Field label={t.prescription.hospital} value={hospital} onChangeText={setHospital} />
        <Field label={t.prescription.reason} value={reason} onChangeText={setReason} placeholder={t.prescription.reasonHint} />
        <DateField label={t.prescription.dateOnSlip} value={date} onChange={setDate} error={dateError} />
      </Card>

      {medicines.map((m, i) => (
        <Card key={i}>
          <View style={styles.medHead}>
            <Heading>{t.prescription.medicineN(i + 1)}</Heading>
            {medicines.length > 1 ? <Button small kind="quiet" label={t.common.remove} onPress={() => removeMedicine(i)} /> : null}
          </View>
          <MedicineForm value={m} onChange={(next) => updateMedicine(i, next)} errors={medErrors[i]} />
        </Card>
      ))}
      <Button kind="soft" label={t.prescription.addAnother} icon="add" onPress={() => setMedicines([...medicines, emptyMedicine(date)])} />

      <Card>
        <Field label={t.common.notes} value={notes} onChangeText={setNotes} multiline placeholder={t.prescription.notesHint} />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={t.prescription.save} icon="checkmark" onPress={save} busy={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({ medHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md } });
