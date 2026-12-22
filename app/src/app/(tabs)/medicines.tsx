// MEDICINES: what he takes now, the doctor's slips they came from, and what
// he used to take (kept, because a new doctor will ask).
import { router } from 'expo-router';
import { Button, Card, Empty, ErrorNote, Heading, ListItem, Loading, Muted, Row, Screen } from '../../components/ui';
import { isoDate, niceDate } from '../../lib/format';
import { timesText } from '../../lib/labels';
import { currentMedicines, listPrescriptions, pastMedicines } from '../../lib/queries';
import { useData } from '../../lib/useData';

export default function MedicinesScreen() {
  const today = isoDate();
  const { data, error } = useData(async (db) => {
    const [current, past, prescriptions] = await Promise.all([
      currentMedicines(db, today),
      pastMedicines(db, today),
      listPrescriptions(db),
    ]);
    return { current, past, prescriptions };
  });

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;
  const { current, past, prescriptions } = data;

  return (
    <Screen>
      <Row>
        <Button label="Add prescription" icon="document-text-outline" onPress={() => router.push('/prescription/new')} />
        <Button kind="secondary" label="Add one medicine" icon="add" onPress={() => router.push('/medicine/new')} />
      </Row>

      <Heading>Taking now</Heading>
      {current.length === 0 ? (
        <Card>
          <Empty
            icon="medkit-outline"
            title="Nothing here yet"
            text="Photograph a prescription or type the medicines in. You can check and fix everything before it's saved."
          />
        </Card>
      ) : (
        current.map((m) => (
          <ListItem
            key={m.id}
            icon="medical-outline"
            title={m.dose ? `${m.name}  ${m.dose}` : m.name}
            subtitle={timesText(m) + (m.end_date ? `, until ${niceDate(m.end_date)}` : '')}
            onPress={() => router.push(`/medicine/${m.id}`)}
          />
        ))
      )}

      <Heading>Prescriptions</Heading>
      {prescriptions.length === 0 ? (
        <Muted>{"Saved doctor's slips appear here, newest first."}</Muted>
      ) : (
        prescriptions.map((p) => (
          <ListItem
            key={p.id}
            icon="document-text-outline"
            title={p.doctor || 'Prescription'}
            subtitle={`${niceDate(p.date)}, ${p.medicine_count} medicine${p.medicine_count === 1 ? '' : 's'}${p.reason ? `, ${p.reason}` : ''}`}
            onPress={() => router.push(`/prescription/${p.id}`)}
          />
        ))
      )}

      {past.length > 0 ? (
        <>
          <Heading>Stopped</Heading>
          {past.map((m) => (
            <ListItem
              key={m.id}
              title={m.name}
              subtitle={`Stopped ${niceDate(m.end_date!)}`}
              onPress={() => router.push(`/medicine/${m.id}`)}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
