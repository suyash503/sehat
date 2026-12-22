// RECORDS: his whole medical history on one timeline (prescriptions, bills,
// visits, diagnoses, test reports, readings), newest first.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Empty, ErrorNote, Group, ListItem, Loading, Num, Screen, Section } from '../../components/ui';
import { formatRupees } from '../../lib/format';
import { dateIn, type Dict } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { CATEGORY, KIND } from '../../lib/labels';
import { timeline, type BillCategory, type RecordKind, type TimelineItem } from '../../lib/queries';
import { color, space } from '../../lib/theme';
import { scanAvailable } from '../../lib/scan';
import { useData } from '../../lib/useData';

function describe(t: Dict, item: TimelineItem) {
  if (item.source === 'prescription') {
    return { icon: 'document-text-outline' as const, label: t.prescription.untitled, tint: color.accentSoft, ink: color.accentDeep, href: `/prescription/${item.id}` };
  }
  if (item.source === 'bill') {
    const c = item.kind as BillCategory;
    return { icon: CATEGORY[c].icon, label: t.history.bill(t.category[c]), tint: color.morning, ink: color.morningInk, href: `/bill/${item.id}` };
  }
  const k = item.kind as RecordKind;
  return { icon: KIND[k].icon, label: t.kind[k], tint: color.night, ink: color.nightInk, href: `/record/${item.id}` };
}

export default function HistoryScreen() {
  const { t, lang } = useT();
  const { data, error } = useData((db) => timeline(db));

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data) return <Loading />;

  // Group by year so a long history stays easy to scan.
  const years = new Map<string, TimelineItem[]>();
  for (const item of data) {
    const y = item.date.slice(0, 4);
    years.set(y, [...(years.get(y) ?? []), item]);
  }

  return (
    <Screen title={t.tabs.history}>
      {scanAvailable ? (
        <View style={styles.actions}>
          <Button label={t.report.read} icon="camera-outline" onPress={() => router.push('/report/new')} />
          <Button kind="quiet" label={t.history.add} icon="add" onPress={() => router.push('/record/new')} />
        </View>
      ) : (
        // No reading service in this build: adding a record (with a report photo) is the main action.
        <Button label={t.history.add} icon="add" onPress={() => router.push('/record/new')} />
      )}
      <Group>
        <ListItem icon="share-outline" title={t.history.summaryTitle} subtitle={t.history.summaryText} onPress={() => router.push('/summary')} />
      </Group>

      {data.length === 0 ? (
        <Card>
          <Empty icon="folder-open-outline" title={t.history.emptyTitle} text={t.history.emptyText} />
        </Card>
      ) : (
        [...years.entries()].map(([year, items]) => (
          <View key={year} style={styles.year}>
            <Section title={year} />
            <Group>
              {items.map((item) => {
                const d = describe(t, item);
                const title =
                  item.source === 'prescription' ? t.history.prescriptionFrom(item.title) : item.source === 'bill' ? item.title || t.category[item.kind as BillCategory] : item.title;
                return (
                  <ListItem
                    key={`${item.source}-${item.id}`}
                    icon={d.icon}
                    tint={d.tint}
                    iconColor={d.ink}
                    title={title}
                    subtitle={[dateIn(lang, item.date), item.source === 'prescription' ? item.detail : item.source === 'record' && item.detail ? `${d.label}: ${item.detail}` : d.label]
                      .filter(Boolean)
                      .join(', ')}
                    right={item.amount_paise !== null ? <Num>{formatRupees(item.amount_paise)}</Num> : undefined}
                    onPress={() => router.push(d.href as never)}
                  />
                );
              })}
            </Group>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ year: { gap: space.md }, actions: { gap: space.xs } });
