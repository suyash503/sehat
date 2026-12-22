// BILLS: every medical bill in one place, this financial year's total by
// category (handy for insurance and tax), and totals month by month.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Empty, ErrorNote, Group, ListItem, Loading, Muted, Num, Screen, Section } from '../../components/ui';
import { financialYear, formatRupees, isoDate } from '../../lib/format';
import { dateIn, monthIn } from '../../lib/i18n';
import { useT } from '../../lib/lang';
import { CATEGORY } from '../../lib/labels';
import { billTotalsByCategory, billTotalsByMonth, listBills } from '../../lib/queries';
import { color, font, space } from '../../lib/theme';
import { useData } from '../../lib/useData';

export default function BillsScreen() {
  const { t, lang } = useT();
  const fy = financialYear(isoDate());
  const fyLabel = t.bills.fy(Number(fy.start.slice(0, 4)), fy.end.slice(2, 4));
  const { data, error } = useData(async (db) => {
    const [bills, byCategory, byMonth] = await Promise.all([listBills(db), billTotalsByCategory(db, fy.start, fy.end), billTotalsByMonth(db, 6)]);
    return { bills, byCategory, byMonth };
  });

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data) return <Loading />;
  const { bills, byCategory, byMonth } = data;
  const fyTotal = byCategory.reduce((sum, c) => sum + c.total, 0);

  return (
    <Screen title={t.tabs.bills}>
      <Button label={t.bills.add} icon="add" onPress={() => router.push('/bill/new')} />

      {bills.length === 0 ? (
        <Card>
          <Empty icon="wallet-outline" title={t.bills.emptyTitle} text={t.bills.emptyText} />
        </Card>
      ) : (
        <>
          <Card>
            <Muted>{t.bills.spentIn(fyLabel)}</Muted>
            <Text style={styles.total}>{formatRupees(fyTotal)}</Text>
            {byCategory.map((c) => (
              <View key={c.category} style={styles.line}>
                <Body>{t.category[c.category]}</Body>
                <Num style={styles.amount}>{formatRupees(c.total)}</Num>
              </View>
            ))}
            {fyTotal === 0 ? <Muted>{t.bills.noneThisYear}</Muted> : null}
          </Card>

          <Section title={t.bills.byMonth} />
          <Card>
            {byMonth.map((m) => (
              <View key={m.month} style={styles.line}>
                <Body>{monthIn(lang, m.month)}</Body>
                <Num style={styles.amount}>{formatRupees(m.total)}</Num>
              </View>
            ))}
          </Card>

          <Section title={t.bills.all} />
          <Group>
            {bills.map((b) => (
              <ListItem
                key={b.id}
                icon={CATEGORY[b.category].icon}
                title={b.payee || t.category[b.category]}
                subtitle={dateIn(lang, b.date)}
                right={<Num style={styles.amount}>{formatRupees(b.amount_paise)}</Num>}
                onPress={() => router.push(`/bill/${b.id}`)}
              />
            ))}
          </Group>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { fontFamily: font.bold, fontSize: 34, color: color.ink, lineHeight: 34 * 1.25, fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  amount: { fontSize: 18 },
});
