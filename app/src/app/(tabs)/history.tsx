// HISTORY: his whole medical history on one timeline (prescriptions, bills,
// visits, diagnoses, test reports, readings), newest first.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Empty, ErrorNote, Heading, ListItem, Loading, Mono, Row, Screen } from '../../components/ui';
import { formatRupees, niceDate } from '../../lib/format';
import { CATEGORY, KIND } from '../../lib/labels';
import { timeline, type BillCategory, type RecordKind, type TimelineItem } from '../../lib/queries';
import { color, space } from '../../lib/theme';
import { useData } from '../../lib/useData';

function describe(item: TimelineItem) {
  if (item.source === 'prescription') return { icon: 'document-text-outline' as const, label: 'Prescription', tint: color.paper2, href: `/prescription/${item.id}` };
  if (item.source === 'bill') {
    const c = CATEGORY[item.kind as BillCategory];
    return { icon: c.icon, label: `Bill, ${c.label.toLowerCase()}`, tint: color.morning, href: `/bill/${item.id}` };
  }
  const k = KIND[item.kind as RecordKind];
  return { icon: k.icon, label: k.label, tint: item.kind === 'reading' ? color.evening : color.night, href: `/record/${item.id}` };
}

export default function HistoryScreen() {
  const { data, error } = useData((db) => timeline(db));

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;

  // Group by year so a long history stays easy to scan.
  const years = new Map<string, TimelineItem[]>();
  for (const item of data) {
    const y = item.date.slice(0, 4);
    years.set(y, [...(years.get(y) ?? []), item]);
  }

  return (
    <Screen>
      <Row>
        <Button label="Add to history" icon="add" onPress={() => router.push('/record/new')} />
        <Button kind="secondary" label="Doctor summary" icon="share-outline" onPress={() => router.push('/summary')} />
      </Row>
      <Button kind="quiet" label="About him: allergies, conditions, blood group" icon="person-circle-outline" onPress={() => router.push('/profile')} />

      {data.length === 0 ? (
        <Card>
          <Empty
            icon="time-outline"
            title="His history starts here"
            text="Add doctor visits, diagnoses, test reports and BP or sugar readings. Prescriptions and bills join this timeline on their own."
          />
        </Card>
      ) : (
        [...years.entries()].map(([year, items]) => (
          <View key={year} style={styles.year}>
            <Heading>{year}</Heading>
            {items.map((item) => {
              const d = describe(item);
              return (
                <ListItem
                  key={`${item.source}-${item.id}`}
                  icon={d.icon}
                  tint={d.tint}
                  title={item.title}
                  subtitle={`${niceDate(item.date)}, ${d.label}${item.detail ? `: ${item.detail}` : ''}`}
                  right={item.amount_paise !== null ? <Mono>{formatRupees(item.amount_paise)}</Mono> : undefined}
                  onPress={() => router.push(d.href as never)}
                />
              );
            })}
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ year: { gap: space.md } });
