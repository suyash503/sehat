// Add or edit a record: a visit, diagnosis, test report, reading or note.
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, Choice, confirm, ErrorNote, Field, Loading, Row, Screen } from '../../components/ui';
import { isoDate } from '../../lib/format';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import { deleteRecord, getRecord, RECORD_KINDS, reportItems, saveRecord, type RecordKind, type ReportItem } from '../../lib/queries';
import { ReportView } from '../../components/ReportView';

export default function RecordScreen() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const db = useSQLiteContext();

  const [loaded, setLoaded] = useState(isNew);
  const [kind, setKind] = useState<RecordKind>('visit');
  const [date, setDate] = useState(isoDate());
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [details, setDetails] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    reportItems(db, Number(id)).then(setItems);
    getRecord(db, Number(id)).then((r) => {
      if (r) {
        setKind(r.kind);
        setDate(r.date);
        setTitle(r.title);
        setValue(r.value);
        setDetails(r.details);
        setPhoto(r.photo);
      }
      setLoaded(true);
    });
  }, [db, id, isNew]);

  if (!loaded) return <Loading />;

  const showValue = kind === 'reading' || kind === 'test';

  async function save() {
    const e = {
      date: checkDate(t, date),
      title: title.trim() ? null : t.record.titleError,
      value: kind === 'reading' && !value.trim() ? t.record.readingError : null,
    };
    setErrors(e);
    if (e.date || e.title || e.value) return;

    setSaving(true);
    setSaveError(null);
    try {
      await saveRecord(db, { kind, date, title: title.trim(), value: showValue ? value.trim() : '', details: details.trim(), photo }, isNew ? undefined : Number(id));
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm(t.record.deleteAsk, t.common.cannotUndo, t.common.delete, t.common.cancel)) {
      await deleteRecord(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      {items.length ? <ReportView items={items} /> : null}
      <Card>
        <Choice label={t.record.what} options={RECORD_KINDS.map((k) => ({ value: k, label: t.kind[k] }))} value={[kind]} onChange={(v) => setKind(v[0])} />
        <Field label={t.record.title} value={title} onChangeText={setTitle} placeholder={t.record.titleHint[kind]} error={errors.title} />
        {kind === 'reading' ? (
          <Row>
            {t.record.readings.map((r) => (
              <Button key={r} small kind="soft" label={r} onPress={() => setTitle(r)} />
            ))}
          </Row>
        ) : null}
        {showValue ? (
          <Field
            label={kind === 'reading' ? t.record.reading : t.record.result}
            value={value}
            onChangeText={setValue}
            placeholder={kind === 'reading' ? '130/85' : '6.8%'}
            numeric
            error={errors.value}
          />
        ) : null}
        <DateField label={t.common.date} value={date} onChange={setDate} error={errors.date} />
      </Card>

      <Card>
        <Field label={t.record.details} value={details} onChangeText={setDetails} multiline placeholder={t.record.detailsHint} />
        <PhotoField photo={photo} onChange={(p) => setPhoto(p?.uri ?? null)} label={t.record.photo} />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? t.record.save : t.common.saveChanges} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? <Button kind="danger" label={t.record.deleteIt} icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
