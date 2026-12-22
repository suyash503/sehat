// DIET: the plan he writes himself. Pick a day to see that day's meals in time
// order; each meal opens its edit screen. The app never suggests foods or
// amounts on its own: that advice belongs to his doctor or dietitian.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Choice, Empty, ErrorNote, Heading, ListItem, Loading, Mono, Muted, Screen } from '../../components/ui';
import { DAY_SHORT, isoDate, WEEKDAYS, weekdayOf, type Weekday } from '../../lib/format';
import { listMeals } from '../../lib/queries';
import { space } from '../../lib/theme';
import { useData } from '../../lib/useData';

function daysText(days: string) {
  const list = days.split(',').filter(Boolean) as Weekday[];
  if (list.length === 7) return 'every day';
  if (list.length === 0) return 'no days chosen';
  return list.map((d) => DAY_SHORT[d]).join(', ');
}

export default function DietScreen() {
  const [day, setDay] = useState<Weekday>(weekdayOf(isoDate()));
  const { data, error } = useData(listMeals);

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;

  const meals = data.filter((m) => m.days.split(',').includes(day));

  return (
    <Screen>
      <Button label="Add a meal" icon="add" onPress={() => router.push('/meal/new')} />

      <Choice
        label="Show the plan for"
        options={WEEKDAYS.map((d) => ({ value: d, label: DAY_SHORT[d] }))}
        value={[day]}
        onChange={(v) => setDay(v[0])}
      />

      {data.length === 0 ? (
        <Card>
          <Empty
            icon="restaurant-outline"
            title="Write your diet plan"
            text="Add each meal with its time and what you eat. Use the plan your doctor or dietitian gave you."
          />
        </Card>
      ) : meals.length === 0 ? (
        <Card>
          <Empty icon="calendar-outline" title={`Nothing planned for ${DAY_SHORT[day]}`} text="Open a meal and turn this day on, or add a new meal." />
        </Card>
      ) : (
        <View style={styles.list}>
          <Heading>{meals.length} meal{meals.length === 1 ? '' : 's'}</Heading>
          {meals.map((m) => (
            <ListItem
              key={m.id}
              title={m.name}
              subtitle={(m.items.split('\n').filter(Boolean).join(', ') || 'No foods added') + ` (${daysText(m.days)})`}
              right={<Mono>{m.time}</Mono>}
              onPress={() => router.push(`/meal/${m.id}`)}
            />
          ))}
        </View>
      )}
      <Muted>Tick meals as you eat them on the Today screen.</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: space.md } });
