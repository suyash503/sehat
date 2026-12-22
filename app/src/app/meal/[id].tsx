// Add or edit one meal in the diet plan. Route: /meal/new or /meal/12
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Button, Card, Choice, confirm, ErrorNote, Field, Heading, Loading, Muted, Row, Screen } from '../../components/ui';
import { DAY_SHORT, WEEKDAYS, type Weekday } from '../../lib/format';
import { deleteMeal, getMeal, saveMeal } from '../../lib/queries';

// Quick-add buttons for everyday foods, so he types less. Just names, no advice.
const COMMON_FOODS = ['Roti', 'Rice', 'Dal', 'Sabzi', 'Curd', 'Salad', 'Fruit', 'Milk', 'Tea', 'Poha', 'Upma', 'Idli', 'Oats', 'Eggs', 'Paneer', 'Sprouts', 'Soup', 'Nuts'];

const MEAL_NAMES = ['Early morning', 'Breakfast', 'Mid-morning', 'Lunch', 'Evening snack', 'Dinner', 'Bedtime'];
const DEFAULT_TIMES: Record<string, string> = {
  'Early morning': '06:30', Breakfast: '08:30', 'Mid-morning': '11:00', Lunch: '13:30', 'Evening snack': '17:00', Dinner: '20:00', Bedtime: '22:00',
};

export default function MealScreen() {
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
    if (!name.trim()) e.name = 'Give the meal a name, like Breakfast.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) e.time = 'Use 24-hour time, like 08:30 or 20:00.';
    if (days.length === 0) e.days = 'Choose at least one day.';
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
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the meal.');
      setSaving(false);
    }
  }

  async function remove() {
    if (await confirm('Delete this meal?', 'It will be removed from the plan on every day.')) {
      await deleteMeal(db, Number(id));
      goBack();
    }
  }

  return (
    <Screen>
      <Card>
        <Field label="Meal" value={name} onChangeText={setName} placeholder="Breakfast" error={errors.name} />
        <Row>
          {MEAL_NAMES.map((n) => (
            <Button
              key={n}
              kind="secondary"
              label={n}
              onPress={() => {
                setName(n);
                if (!time) setTime(DEFAULT_TIMES[n]);
              }}
            />
          ))}
        </Row>
        <Field label="Time" value={time} onChangeText={setTime} placeholder="08:30" mono maxLength={5} error={errors.time} hint="24-hour time, like 08:30 or 20:00" />
      </Card>

      <Card>
        <Field label="What he eats (one per line)" value={items} onChangeText={setItems} multiline placeholder={'2 roti\n1 bowl dal\nSalad'} />
        <Muted>Tap to add</Muted>
        <Row>
          {COMMON_FOODS.map((f) => (
            <Button key={f} kind="secondary" label={f} onPress={() => addFood(f)} />
          ))}
        </Row>
      </Card>

      <Card>
        <Choice
          label="Which days"
          multi
          options={WEEKDAYS.map((d) => ({ value: d, label: DAY_SHORT[d] }))}
          value={days}
          onChange={setDays}
        />
        {errors.days ? <ErrorNote message={errors.days} /> : null}
        <Row>
          <Button kind="quiet" label="Every day" onPress={() => setDays([...WEEKDAYS])} />
          <Button kind="quiet" label="Weekdays" onPress={() => setDays(['mon', 'tue', 'wed', 'thu', 'fri'])} />
        </Row>
      </Card>

      <Card>
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Less salt, no sugar in tea" />
      </Card>

      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={isNew ? 'Add to plan' : 'Save changes'} icon="checkmark" onPress={save} busy={saving} />
      {!isNew ? (
        <>
          <Heading>Remove</Heading>
          <Button kind="danger" label="Delete meal" icon="trash-outline" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
