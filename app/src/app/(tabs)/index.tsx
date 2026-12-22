// TODAY: the screen he opens every morning. Medicines grouped by time of day
// with a tick for each dose, then today's meals from his own diet plan.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Body, Button, Card, CheckRow, Empty, ErrorNote, Group, IconButton, Loading, Muted, Num, ProgressBar, Screen, Section, type IconName } from '../../components/ui';
import { daysBetween, isoDate, weekdayOf } from '../../lib/format';
import { dateIn, DAY_LONG } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { currentMedicines, dosesTaken, mealsEaten, mealsForDay, setDoseTaken, setMealEaten, SLOTS, type Medicine, type Slot } from '../../lib/queries';
import { color, font, space } from '../../lib/theme';
import { useData } from '../../lib/useData';

const SLOT_LOOK: Record<Slot, { icon: IconName; tint: string; ink: string }> = {
  morning: { icon: 'partly-sunny', tint: color.morning, ink: color.morningInk },
  afternoon: { icon: 'sunny', tint: color.afternoon, ink: color.afternoonInk },
  night: { icon: 'moon', tint: color.night, ink: color.nightInk },
};

function greetingKey(hour: number) {
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
}

export default function TodayScreen() {
  const { t, lang } = useT();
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

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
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
    <Screen
      mountains
      title={t.greeting[greetingKey(new Date().getHours())]}
      subtitle={`${DAY_LONG[lang][weekdayOf(today)]}, ${dateIn(lang, today)}`}
      action={<IconButton icon="settings-outline" label={t.today.settings} onPress={() => router.push('/settings')} />}
    >
      {totalDoses > 0 ? (
        <Card>
          <Body style={styles.strong}>{taken.size >= totalDoses ? t.today.allDone : t.today.dosesTaken(taken.size, totalDoses)}</Body>
          <ProgressBar value={taken.size / totalDoses} label={t.today.dosesTaken(taken.size, totalDoses)} />
        </Card>
      ) : null}

      {endingSoon.length > 0 ? (
        <Card tint={color.warnSoft}>
          <View style={styles.warnHead}>
            <Ionicons name="time-outline" size={22} color={color.warn} aria-hidden />
            <Body style={[styles.strong, { color: color.warn }]}>{t.today.runningOut}</Body>
          </View>
          {endingSoon.map((m) => (
            <Body key={m.id}>{t.today.daysLeft(m.name, daysBetween(today, m.end_date!))}</Body>
          ))}
          <Muted>{t.today.askBeforeStopping}</Muted>
        </Card>
      ) : null}

      {medicines.length === 0 ? (
        <Card>
          <Empty
            icon="medkit-outline"
            title={t.today.noMedicines}
            text={t.today.noMedicinesText}
            action={<Button label={t.medicines.addPrescription} icon="add" onPress={() => router.push('/prescription/new')} />}
          />
        </Card>
      ) : (
        SLOTS.map((slot) => {
          const list = medicines.filter((m) => m[slot] === 1);
          if (list.length === 0) return null;
          const look = SLOT_LOOK[slot];
          return (
            <View key={slot} style={styles.block}>
              <View style={styles.slotHead}>
                <View style={[styles.slotIcon, { backgroundColor: look.tint }]} aria-hidden>
                  <Ionicons name={look.icon} size={18} color={look.ink} />
                </View>
                <Section title={t.slot[slot]} />
              </View>
              <Group>
                {list.map((m) => (
                  <CheckRow
                    key={m.id}
                    checked={taken.has(`${m.id}:${slot}`)}
                    onToggle={() => toggleDose(m, slot)}
                    title={m.name}
                    detail={[m.dose, t.food[m.food]].filter(Boolean).join(', ')}
                  />
                ))}
              </Group>
            </View>
          );
        })
      )}

      <View style={styles.block}>
        <Section title={t.today.meals} action={meals.length ? <Button small kind="quiet" label={t.today.editPlan} onPress={() => router.push('/diet')} /> : undefined} />
        {meals.length === 0 ? (
          <Card>
            <Empty
              icon="restaurant-outline"
              title={t.today.noMeals}
              text={t.today.noMealsText}
              action={<Button kind="soft" label={t.today.planMeal} icon="add" onPress={() => router.push('/meal/new')} />}
            />
          </Card>
        ) : (
          <Group>
            {meals.map((m) => (
              <CheckRow
                key={m.id}
                checked={eaten.has(m.id)}
                onToggle={() => toggleMeal(m.id)}
                title={m.name}
                detail={m.items.split('\n').filter(Boolean).join(', ') || undefined}
                leading={<Num style={styles.time}>{m.time}</Num>}
              />
            ))}
          </Group>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  strong: { fontFamily: font.semibold },
  warnHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  block: { gap: space.md },
  slotHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  slotIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  time: { fontSize: 18, minWidth: 54 },
});
