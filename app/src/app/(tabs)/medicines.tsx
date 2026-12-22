// MEDICINES: what he takes now, the prescriptions they came from, and what
// he used to take (kept, because a new doctor will ask).
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Empty, ErrorNote, Group, ListItem, Loading, Muted, Screen, Section } from '../../components/ui';
import { isoDate } from '../../lib/format';
import { dateIn, timesIn } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { currentMedicines, listPrescriptions, pastMedicines } from '../../lib/queries';
import { space } from '../../lib/theme';
import { useData } from '../../lib/useData';

export default function MedicinesScreen() {
  const { t, lang } = useT();
  const today = isoDate();
  const { data, error } = useData(async (db) => {
    const [current, past, prescriptions] = await Promise.all([currentMedicines(db, today), pastMedicines(db, today), listPrescriptions(db)]);
    return { current, past, prescriptions };
  });

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data) return <Loading />;
  const { current, past, prescriptions } = data;

  return (
    <Screen title={t.tabs.medicines}>
      <View style={styles.actions}>
        <Button label={t.medicines.addPrescription} icon="camera-outline" onPress={() => router.push('/prescription/new')} />
        <Button kind="quiet" label={t.medicines.addOne} icon="add" onPress={() => router.push('/medicine/new')} />
      </View>

      <Section title={t.medicines.takingNow} />
      {current.length === 0 ? (
        <Card>
          <Empty icon="medkit-outline" title={t.medicines.emptyTitle} text={t.medicines.emptyText} />
        </Card>
      ) : (
        <Group>
          {current.map((m) => (
            <ListItem
              key={m.id}
              icon="medical"
              title={m.dose ? `${m.name}, ${m.dose}` : m.name}
              subtitle={timesIn(t, m) + (m.end_date ? `, ${t.until(dateIn(lang, m.end_date))}` : '')}
              onPress={() => router.push(`/medicine/${m.id}`)}
            />
          ))}
        </Group>
      )}

      <Section title={t.medicines.prescriptions} />
      {prescriptions.length === 0 ? (
        <Muted>{t.medicines.noPrescriptions}</Muted>
      ) : (
        <Group>
          {prescriptions.map((p) => (
            <ListItem
              key={p.id}
              icon="document-text-outline"
              title={p.doctor || t.prescription.untitled}
              subtitle={[dateIn(lang, p.date), t.medicines.medicineCount(p.medicine_count), p.reason].filter(Boolean).join(', ')}
              onPress={() => router.push(`/prescription/${p.id}`)}
            />
          ))}
        </Group>
      )}

      {past.length > 0 ? (
        <>
          <Section title={t.medicines.stopped} />
          <Group>
            {past.map((m) => (
              <ListItem key={m.id} title={m.name} subtitle={t.stoppedOn(dateIn(lang, m.end_date!))} onPress={() => router.push(`/medicine/${m.id}`)} />
            ))}
          </Group>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ actions: { gap: space.xs } });
