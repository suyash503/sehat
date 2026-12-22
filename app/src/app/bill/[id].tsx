// Add or edit a bill. Route: /bill/new or /bill/7
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, Choice, confirm, ErrorNote, Field, Loading, Screen } from '../../components/ui';
import { isoDate, paiseToInput, rupeesToPaise } from '../../lib/format';
import { CATEGORY } from '../../lib/labels';
import { BILL_CATEGORIES, deleteBill, getBill, saveBill, type BillCategory } from '../../lib/queries';

export default function BillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const db = useSQLiteContext();

  const [loaded, setLoaded] = useState(isNew);
  const [date, setDate] = useState(isoDate());
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<BillCategory>('medicines');
  const [payee, setPayee] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    getBill(db, Number(id)).then((b) => {
      if (b) {
        setDate(b.date);
        setAmount(paiseToInput(b.amount_paise));
        setCategory(b.category);
        setPayee(b.payee);
        setPhoto(b.photo);
        setNotes(b.notes);
      }
      setLoaded(true);
    });
  }, [db, id, isNew]);

  if (!loaded) return <Loading />;

  async function save() {
    const paise = rupeesToPaise(amount);
    const e = {
      date: checkDate(date),
      amount: paise === null ? 'Enter the amount in rupees, like 450 or 1250.50.' : null,
    };
    setErrors(e);
    if (e.date || e.amount) return;

    setSaving(true);
    setSaveError(null);
    try {
      await saveBill(db, { date, amount_paise: paise!, category, payee: payee.trim(), photo, notes: notes.trim() }, isNew ? undefined : Number(id));
      goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the bill.');
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm('Delete this bill?', 'This cannot be undone.')) {
      await deleteBill(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <Field
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          placeholder="450"
          inputMode="decimal"
          mono
          error={errors.amount}
        />
        <Choice
          label="What for"
          options={BILL_CATEGORIES.map((c) => ({ value: c, label: CATEGORY[c].label }))}
          value={[category]}
          onChange={(v) => setCategory(v[0])}
        />
        <Field label="Paid to" value={payee} onChangeText={setPayee} placeholder="Apollo Pharmacy" />
        <DateField label="Date on the bill" value={date} onChange={setDate} error={errors.date} />
      </Card>

      <Card>
        <PhotoField photo={photo} onChange={(p) => setPhoto(p?.uri ?? null)} label="Bill photo" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Claimed on insurance? Bill number?" />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? 'Save bill' : 'Save changes'} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? <Button kind="danger" label="Delete bill" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
