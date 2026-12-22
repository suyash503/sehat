// Add or edit one meal in the diet plan. Route: /meal/new or /meal/12
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Button, Card, Choice, confirm, ErrorNote, Field, Loading, Muted, Row, Screen } from '../../components/ui';
import { WEEKDAYS, type Weekday } from '../../lib/format';
import { DAY_SHORT } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { goBack } from '../../lib/nav';
import { deleteMeal, getMeal, saveMeal } from '../../lib/queries';

// Default times for the meal names, in the same order as t.meal.names.
const DEFAULT_TIMES = ['06:30', '08:30', '11:00', '13:30', '17:00', '20:00', '22:00'];

export default function MealScreen() {
  const { t, lang } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const db = useSQLiteContext();

  const [loaded, setLoaded] = useState(isNew);
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [items, setItems] = useState('');
  const [days, setDays] = useState<Weekday[]>([...WEEKDAYS]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    getMeal(db, Number(id)).then((m) => {
      if (m) {
        setName(m.name);
        setTime(m.time);
        setItems(m.items);
        setDays(m.days.split(',').filter(Boolean) as Weekday[]);
        setNotes(m.notes);
      }
      setLoaded(true);
    });
  }, [db, id, isNew]);

  if (!loaded) return <Loading />;

  function addFood(food: string) {
    const list = items.split('\n').map((s) => s.trim()).filter(Boolean);
    if (list.some((f) => f.toLowerCase() === food.toLowerCase())) return;
    setItems([...list, food].join('\n'));
  }

  async function save() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = t.meal.nameError;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) e.time = t.meal.timeError;
    if (days.length === 0) e.days = t.meal.daysError;
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    setSaveError(null);
    try {
      const cleanItems = items.split('\n').map((s) => s.trim()).filter(Boolean).join('\n');
      // Keep days in Mon..Sun order no matter which order they were tapped.
      const orderedDays = WEEKDAYS.filter((d) => days.includes(d)).join(',');
      await saveMeal(db, { name: name.trim(), time, items: cleanItems, days: orderedDays, notes: notes.trim() }, isNew ? undefined : Number(id));
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm(t.meal.deleteAsk, t.meal.deleteText, t.common.delete, t.common.cancel)) {
      await deleteMeal(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <Field label={t.meal.name} value={name} onChangeText={setName} placeholder={t.meal.names[1]} error={errors.name} />
        <Row>
          {t.meal.names.map((n, i) => (
            <Button
              key={n}
              small
              kind="soft"
              label={n}
              onPress={() => {
                setName(n);
                if (!time) setTime(DEFAULT_TIMES[i]);
              }}
            />
          ))}
        </Row>
        <Field label={t.meal.time} value={time} onChangeText={setTime} placeholder="08:30" numeric maxLength={5} error={errors.time} hint={t.meal.timeHint} />
      </Card>

      <Card>
        <Field label={t.meal.foods} value={items} onChangeText={setItems} multiline placeholder={t.meal.foodsHint} />
        <Muted>{t.meal.tapToAdd}</Muted>
        <Row>
          {t.meal.common.map((f) => (
            <Button key={f} small kind="soft" label={f} onPress={() => addFood(f)} />
          ))}
        </Row>
      </Card>

      <Card>
        <Choice label={t.meal.days} multi even options={WEEKDAYS.map((d) => ({ value: d, label: DAY_SHORT[lang][d] }))} value={days} onChange={setDays} />
        {errors.days ? <ErrorNote message={errors.days} /> : null}
        <Row>
          <Button small kind="quiet" label={t.meal.everyDay} onPress={() => setDays([...WEEKDAYS])} />
          <Button small kind="quiet" label={t.meal.weekdays} onPress={() => setDays(['mon', 'tue', 'wed', 'thu', 'fri'])} />
        </Row>
      </Card>

      <Card>
        <Field label={t.common.notes} value={notes} onChangeText={setNotes} multiline placeholder={t.meal.notesHint} />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? t.meal.add : t.common.saveChanges} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? <Button kind="danger" label={t.meal.deleteIt} icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
