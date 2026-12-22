// Shows a lab report's results in plain words: a one-line count, the summary,
// then every test with its value, a Low / Normal / High mark (word + icon, never
// colour alone) and what it means. Out-of-range results come first.
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '../lib/lang';
import type { ReportFlag, ReportItemInput } from '../lib/queries';
import { color, font, radius, size, space } from '../lib/theme';
import { Body, Card, Group, Heading, Muted, Section, type IconName } from './ui';

const FLAG_LOOK: Record<ReportFlag, { icon: IconName; bg: string; ink: string }> = {
  high: { icon: 'arrow-up', bg: color.warnSoft, ink: color.warn },
  low: { icon: 'arrow-down', bg: color.night, ink: color.nightInk },
  normal: { icon: 'checkmark', bg: color.accentSoft, ink: color.accentDeep },
  unknown: { icon: 'remove', bg: color.sunken, ink: color.muted },
};

const ORDER: Record<ReportFlag, number> = { high: 0, low: 0, unknown: 1, normal: 2 };

export function outsideCount(items: ReportItemInput[]) {
  return items.filter((t) => t.flag === 'high' || t.flag === 'low').length;
}

function FlagChip({ flag }: { flag: ReportFlag }) {
  const { t } = useT();
  const look = FLAG_LOOK[flag];
  return (
    <View style={[styles.chip, { backgroundColor: look.bg }]}>
      <Ionicons name={look.icon} size={16} color={look.ink} aria-hidden />
      <Text style={[styles.chipText, { color: look.ink }]}>{t.report.flag[flag]}</Text>
    </View>
  );
}

export function ReportView({
  items,
  summary,
  askDoctor = [],
  unclear = [],
}: {
  items: ReportItemInput[];
  summary?: string;
  askDoctor?: string[];
  unclear?: string[];
}) {
  const { t } = useT();
  const sorted = [...items].map((item, i) => ({ item, i })).sort((a, b) => ORDER[a.item.flag] - ORDER[b.item.flag] || a.i - b.i);
  const outside = outsideCount(items);

  return (
    <View style={styles.gap}>
      <Card tint={outside ? color.warnSoft : color.accentSoft}>
        <Heading style={{ color: outside ? color.warn : color.accentDeep }}>{t.report.outside(outside, items.length)}</Heading>
        {summary ? <Body>{summary}</Body> : null}
      </Card>

      <Section title={t.report.results} />
      <Group>
        {sorted.map(({ item }, i) => (
          <View key={i} style={styles.item} accessible accessibilityLabel={`${item.simple_name || item.name}, ${item.value} ${item.unit}, ${t.report.flag[item.flag]}. ${item.meaning}`}>
            <View style={styles.itemHead}>
              <Text style={styles.itemName}>{item.simple_name || item.name}</Text>
              <FlagChip flag={item.flag} />
            </View>
            <Text style={styles.value}>
              {item.value}
              {item.unit ? <Text style={styles.unit}>{` ${item.unit}`}</Text> : null}
            </Text>
            <Muted>{[item.simple_name ? item.name : '', item.range ? t.report.normalRange(item.range) : ''].filter(Boolean).join(', ')}</Muted>
            {item.meaning ? <Body>{item.meaning}</Body> : null}
          </View>
        ))}
      </Group>

      {askDoctor.length ? (
        <Card>
          <Heading>{t.report.askDoctor}</Heading>
          {askDoctor.map((q) => (
            <View key={q} style={styles.question}>
              <Ionicons name="help-circle-outline" size={22} color={color.accentDeep} aria-hidden />
              <Body style={styles.flex}>{q}</Body>
            </View>
          ))}
        </Card>
      ) : null}

      {unclear.length ? (
        <Card tint={color.warnSoft}>
          <Body style={styles.strong}>{t.report.unclear}</Body>
          {unclear.map((u) => (
            <Muted key={u}>{u}</Muted>
          ))}
        </Card>
      ) : null}

      <Muted>{t.report.notDiagnosis}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.lg },
  strong: { fontFamily: font.semibold },
  item: { paddingVertical: space.md, paddingHorizontal: space.lg, gap: 2 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  itemName: { flex: 1, fontFamily: font.semibold, fontSize: size.body, color: color.ink, lineHeight: size.body * 1.35 },
  value: { fontFamily: font.bold, fontSize: size.title, color: color.ink, fontVariant: ['tabular-nums'], lineHeight: size.title * 1.3 },
  unit: { fontFamily: font.medium, fontSize: size.label, color: color.muted },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: font.semibold, fontSize: size.small },
  question: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
});
