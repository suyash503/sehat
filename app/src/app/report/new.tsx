// Read a lab report: photo -> the AI reads every value and explains it in the
// app's language -> he looks it over -> one tap saves it to his records.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { outsideCount, ReportView } from '../../components/ReportView';
import { Button, Card, ErrorNote, Field, Heading, Muted, Screen } from '../../components/ui';
import { isoDate, isValidIso } from '../../lib/format';
import { useT } from '../../lib/lang';
import type { PickedPhoto } from '../../lib/photos';
import { saveReport } from '../../lib/queries';
import { readReport, scanAvailable, ScanError, type ReportResult } from '../../lib/scan';

export default function ReadReportScreen() {
  const { t, lang } = useT();
  const db = useSQLiteContext();
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(isoDate());
  const [dateError, setDateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function choosePhoto(p: PickedPhoto | null) {
    // A new photo means the old reading no longer applies.
    setPhoto(p);
    setResult(null);
    setReadError(null);
  }

  async function read() {
    if (!photo?.base64) return;
    setReading(true);
    setReadError(null);
    try {
      const r = await readReport(photo.base64, lang);
      setResult(r);
      setTitle(r.title || r.lab || t.report.defaultTitle);
      if (r.date && isValidIso(r.date)) setDate(r.date);
    } catch (e) {
      setReadError(t.scanError[e instanceof ScanError ? e.code : 'failed']);
    } finally {
      setReading(false);
    }
  }

  async function save() {
    if (!result) return;
    const dErr = checkDate(t, date);
    setDateError(dErr);
    if (dErr) return;
    setSaving(true);
    setSaveError(null);
    try {
      const id = await saveReport(
        db,
        {
          kind: 'test',
          date,
          title: title.trim() || t.report.defaultTitle,
          value: t.report.outside(outsideCount(result.tests), result.tests.length),
          details: [result.summary, ...result.ask_doctor.map((q) => `- ${q}`)].filter(Boolean).join('\n'),
          photo: photo?.uri ?? null,
        },
        result.tests,
      );
      router.replace(`/record/${id}`);
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Heading>{t.report.photo}</Heading>
        {!photo ? <Muted>{t.report.photoHint}</Muted> : null}
        <PhotoField photo={photo?.uri ?? null} onChange={choosePhoto} label={t.report.photo} />
        {photo && scanAvailable && !result ? (
          <Button label={t.report.readIt} icon="sparkles-outline" onPress={read} busy={reading} disabled={!photo.base64} />
        ) : null}
        <View accessibilityLiveRegion="polite" aria-live="polite">
          {reading ? <Muted>{t.report.reading}</Muted> : null}
          {readError ? <ErrorNote message={readError} /> : null}
        </View>
        {!scanAvailable ? (
          <>
            <Muted>{t.report.off}</Muted>
            <Button kind="soft" label={t.report.saveByHand} icon="document-outline" onPress={() => router.replace('/record/new')} />
          </>
        ) : null}
      </Card>

      {result && result.tests.length === 0 ? <ErrorNote message={[t.report.noTests, ...result.unclear].join(' ')} /> : null}

      {result && result.tests.length > 0 ? (
        <>
          <ReportView items={result.tests} summary={result.summary} askDoctor={result.ask_doctor} unclear={result.unclear} />
          <Card>
            <Field label={t.report.title} value={title} onChangeText={setTitle} />
            <DateField label={t.report.dateOnReport} value={date} onChange={setDate} error={dateError} />
          </Card>
          {saveError ? <ErrorNote message={saveError} /> : null}
          <Button label={t.report.save} icon="checkmark" onPress={save} busy={saving} />
        </>
      ) : null}
    </Screen>
  );
}
