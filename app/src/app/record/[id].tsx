// Add or edit a history entry: a visit, diagnosis, test report, reading or note.
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, Choice, confirm, ErrorNote, Field, Loading, Row, Screen } from '../../components/ui';
import { isoDate } from '../../lib/format';
import { KIND } from '../../lib/labels';
import { deleteRecord, getRecord, RECORD_KINDS, saveRecord, type RecordKind } from '../../lib/queries';

const TITLE_HINT: Record<RecordKind, string> = {
  visit: 'Checkup with Dr. Sharma',
  diagnosis: 'Type 2 diabetes',
  test: 'HbA1c blood test',
  reading: 'Blood pressure',
  note: 'Felt dizzy after lunch',
};

export default function RecordScreen() {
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
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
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
      date: checkDate(date),
      title: title.trim() ? null : 'Add a short title.',
      value: kind === 'reading' && !value.trim() ? 'Add the reading, like 130/85.' : null,
    };
    setErrors(e);
    if (e.date || e.title || e.value) return;

    setSaving(true);
    setSaveError(null);
    try {
      await saveRecord(
        db,
        { kind, date, title: title.trim(), value: showValue ? value.trim() : '', details: details.trim(), photo },
        isNew ? undefined : Number(id),
      );
      goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save this entry.');
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm('Delete this entry?', 'This cannot be undone.')) {
      await deleteRecord(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <Choice
          label="What is it"
          options={RECORD_KINDS.map((k) => ({ value: k, label: KIND[k].label }))}
          value={[kind]}
          onChange={(v) => setKind(v[0])}
        />
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={TITLE_HINT[kind]} error={errors.title} />
        {kind === 'reading' ? (
          <Row>
            {['Blood pressure', 'Sugar (fasting)', 'Sugar (after food)', 'Weight', 'Pulse'].map((t) => (
              <Button key={t} kind="secondary" label={t} onPress={() => setTitle(t)} />
            ))}
          </Row>
        ) : null}
        {showValue ? (
          <Field
            label={kind === 'reading' ? 'Reading' : 'Result'}
            value={value}
            onChangeText={setValue}
            placeholder={kind === 'reading' ? '130/85' : '6.8%'}
            mono
            error={errors.value}
          />
        ) : null}
        <DateField label="Date" value={date} onChange={setDate} error={errors.date} />
      </Card>

      <Card>
        <Field label="Details" value={details} onChangeText={setDetails} multiline placeholder="What the doctor said, next visit date..." />
        <PhotoField photo={photo} onChange={(p) => setPhoto(p?.uri ?? null)} label="Report photo" />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? 'Save to history' : 'Save changes'} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? <Button kind="danger" label="Delete entry" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
