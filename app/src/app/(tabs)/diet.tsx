// DIET: the plan he writes himself. Pick a day to see that day's meals in time
// order; each meal opens its edit screen. The app never suggests foods or
// amounts on its own: that advice belongs to his doctor or dietitian.
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Card, Choice, Empty, ErrorNote, Group, ListItem, Loading, Muted, Num, Screen, Section } from '../../components/ui';
import { isoDate, WEEKDAYS, weekdayOf, type Weekday } from '../../lib/format';
import { DAY_LONG, DAY_SHORT } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { listMeals } from '../../lib/queries';
import { useData } from '../../lib/useData';

export default function DietScreen() {
  const { t, lang } = useT();
  const [day, setDay] = useState<Weekday>(weekdayOf(isoDate()));
  const { data, error } = useData(listMeals);

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data) return <Loading />;

  const meals = data.filter((m) => m.days.split(',').includes(day));

  return (
    <Screen title={t.tabs.diet}>
      <Button label={t.diet.addMeal} icon="add" onPress={() => router.push('/meal/new')} />

      {data.length === 0 ? (
        <Card>
          <Empty icon="restaurant-outline" title={t.diet.emptyTitle} text={t.diet.emptyText} />
        </Card>
      ) : (
        <>
          <Choice even options={WEEKDAYS.map((d) => ({ value: d, label: DAY_SHORT[lang][d] }))} value={[day]} onChange={(v) => setDay(v[0])} />
          {meals.length === 0 ? (
            <Card>
              <Empty icon="calendar-outline" title={t.diet.nothingOn(DAY_LONG[lang][day])} text={t.diet.nothingOnText} />
            </Card>
          ) : (
            <>
              <Section title={`${DAY_LONG[lang][day]}, ${t.diet.mealCount(meals.length)}`} />
              <Group>
                {meals.map((m) => (
                  <ListItem
                    key={m.id}
                    title={m.name}
                    subtitle={m.items.split('\n').filter(Boolean).join(', ') || t.diet.noFoods}
                    right={<Num>{m.time}</Num>}
                    onPress={() => router.push(`/meal/${m.id}`)}
                  />
                ))}
              </Group>
              <Muted>{t.diet.tickHint}</Muted>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
