// Add or edit a bill. Route: /bill/new or /bill/7
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { checkDate, DateField, PhotoField } from '../../components/fields';
import { Button, Card, Choice, confirm, ErrorNote, Field, Loading, Screen } from '../../components/ui';
import { isoDate, paiseToInput, rupeesToPaise } from '../../lib/format';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import { BILL_CATEGORIES, deleteBill, getBill, saveBill, type BillCategory } from '../../lib/queries';

export default function BillScreen() {
  const { t } = useT();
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
    const e = { date: checkDate(t, date), amount: paise === null ? t.bill.amountError : null };
    setErrors(e);
    if (e.date || e.amount) return;

    setSaving(true);
    setSaveError(null);
    try {
      await saveBill(db, { date, amount_paise: paise!, category, payee: payee.trim(), photo, notes: notes.trim() }, isNew ? undefined : Number(id));
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm(t.bill.deleteAsk, t.common.cannotUndo, t.common.delete, t.common.cancel)) {
      await deleteBill(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <Field label={t.bill.amount} value={amount} onChangeText={setAmount} placeholder="450" inputMode="decimal" numeric error={errors.amount} />
        <Choice label={t.bill.what} options={BILL_CATEGORIES.map((c) => ({ value: c, label: t.category[c] }))} value={[category]} onChange={(v) => setCategory(v[0])} />
        <Field label={t.bill.paidTo} value={payee} onChangeText={setPayee} placeholder={t.bill.paidToHint} />
        <DateField label={t.bill.date} value={date} onChange={setDate} error={errors.date} />
      </Card>

      <Card>
        <PhotoField photo={photo} onChange={(p) => setPhoto(p?.uri ?? null)} label={t.screens.bill} />
        <Field label={t.common.notes} value={notes} onChangeText={setNotes} multiline placeholder={t.bill.notesHint} />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? t.bill.save : t.common.saveChanges} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? <Button kind="danger" label={t.bill.deleteIt} icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
