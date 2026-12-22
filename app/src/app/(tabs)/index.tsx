// TODAY: the screen he opens every morning. Medicines grouped like a pill
// organiser (morning / afternoon / night) with a tick for each dose, then
// today's meals from his own diet plan.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Body, Button, Card, CheckRow, Empty, ErrorNote, Heading, Loading, Mono, Muted, Row, Screen, Title } from '../../components/ui';
import { FOOD_TEXT } from '../../lib/labels';
import { daysBetween, isoDate, niceDate, weekdayOf } from '../../lib/format';
import {
  currentMedicines,
  dosesTaken,
  mealsEaten,
  mealsForDay,
  setDoseTaken,
  setMealEaten,
  SLOTS,
  type Medicine,
  type Slot,
} from '../../lib/queries';
import { color, space } from '../../lib/theme';
import { useData } from '../../lib/useData';

const SLOT_INFO: Record<Slot, { label: string; tint: string }> = {
  morning: { label: 'Morning', tint: color.morning },
  afternoon: { label: 'Afternoon', tint: color.afternoon },
  night: { label: 'Night', tint: color.night },
};

const WEEKDAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

export default function TodayScreen() {
  const today = isoDate();
  const { db, data, error, reload } = useData(async (db) => {
    const [medicines, taken, meals, eaten] = await Promise.all([
      currentMedicines(db, today),
      dosesTaken(db, today),
      mealsForDay(db, today),
      mealsEaten(db, today),
    ]);
    return { medicines, taken, meals, eaten };
  });

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;

  const { medicines, taken, meals, eaten } = data;
  const totalDoses = medicines.reduce((n, m) => n + m.morning + m.afternoon + m.night, 0);
  const endingSoon = medicines.filter((m) => m.end_date && daysBetween(today, m.end_date) <= 5);

  async function toggleDose(m: Medicine, slot: Slot) {
    await setDoseTaken(db, m.id, today, slot, !taken.has(`${m.id}:${slot}`));
    reload();
  }

  async function toggleMeal(id: number) {
    await setMealEaten(db, id, today, !eaten.has(id));
    reload();
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Muted>{WEEKDAY_NAMES[weekdayOf(today)]}</Muted>
        <Title>{niceDate(today)}</Title>
        {totalDoses > 0 ? (
          <Body>
            <Mono>{taken.size}</Mono> of <Mono>{totalDoses}</Mono> doses taken
          </Body>
        ) : null}
      </View>

      {endingSoon.length > 0 ? (
        <Card tint={color.dangerSoft}>
          <Heading>Running out soon</Heading>
          {endingSoon.map((m) => {
            const left = daysBetween(today, m.end_date!);
            return (
              <Body key={m.id}>
                {m.name}: {left <= 0 ? 'last day today' : `${left} day${left === 1 ? '' : 's'} left`}
              </Body>
            );
          })}
          <Muted>Ask the doctor or chemist before stopping a medicine.</Muted>
        </Card>
      ) : null}

      <Heading>Medicines</Heading>
      {medicines.length === 0 ? (
        <Card>
          <Empty
            icon="medkit-outline"
            title="No medicines yet"
            text="Add a prescription and its medicines show up here, sorted into morning, afternoon and night."
            action={<Button label="Add prescription" icon="add" onPress={() => router.push('/prescription/new')} />}
          />
        </Card>
      ) : (
        SLOTS.map((slot) => {
          const list = medicines.filter((m) => m[slot] === 1);
          if (list.length === 0) return null;
          return (
            <Card key={slot} tint={SLOT_INFO[slot].tint}>
              <Heading>{SLOT_INFO[slot].label}</Heading>
              {list.map((m) => (
                <CheckRow
                  key={m.id}
                  checked={taken.has(`${m.id}:${slot}`)}
                  onToggle={() => toggleDose(m, slot)}
                  title={m.name}
                  detail={[m.dose, FOOD_TEXT[m.food]].filter(Boolean).join(', ')}
                />
              ))}
            </Card>
          );
        })
      )}

      <Row style={styles.between}>
        <Heading>Meals</Heading>
        <Button kind="quiet" label="Edit diet plan" onPress={() => router.push('/diet')} />
      </Row>
      {meals.length === 0 ? (
        <Card>
          <Empty
            icon="restaurant-outline"
            title="No meals planned for today"
            text="Write your own diet plan: what you eat and when. Today's meals will show here."
            action={<Button label="Plan a meal" icon="add" onPress={() => router.push('/meal/new')} />}
          />
        </Card>
      ) : (
        <Card>
          {meals.map((m) => (
            <CheckRow
              key={m.id}
              checked={eaten.has(m.id)}
              onToggle={() => toggleMeal(m.id)}
              title={m.name}
              detail={m.items.split('\n').filter(Boolean).join(', ') || undefined}
              leading={<Mono style={styles.time}>{m.time}</Mono>}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs, paddingTop: space.sm },
  between: { justifyContent: 'space-between' },
  time: { minWidth: 52 },
});
