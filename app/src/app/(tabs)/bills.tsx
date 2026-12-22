// BILLS: every medical bill in one place, this financial year's total by
// category (handy for insurance and tax), and totals month by month.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Body, Button, Card, Empty, ErrorNote, Heading, ListItem, Loading, Mono, Muted, Row, Screen, Title } from '../../components/ui';
import { financialYear, formatRupees, isoDate, monthLabel, niceDate } from '../../lib/format';
import { CATEGORY } from '../../lib/labels';
import { billTotalsByCategory, billTotalsByMonth, listBills } from '../../lib/queries';
import { color, space } from '../../lib/theme';
import { useData } from '../../lib/useData';

export default function BillsScreen() {
  const fy = financialYear(isoDate());
  const { data, error } = useData(async (db) => {
    const [bills, byCategory, byMonth] = await Promise.all([
      listBills(db),
      billTotalsByCategory(db, fy.start, fy.end),
      billTotalsByMonth(db, 6),
    ]);
    return { bills, byCategory, byMonth };
  });

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;
  const { bills, byCategory, byMonth } = data;
  const fyTotal = byCategory.reduce((sum, c) => sum + c.total, 0);

  return (
    <Screen>
      <Button label="Add a bill" icon="add" onPress={() => router.push('/bill/new')} />

      {bills.length === 0 ? (
        <Card>
          <Empty
            icon="receipt-outline"
            title="No bills yet"
            text="Add pharmacy, doctor, test and hospital bills with a photo. Totals for the year add up here."
          />
        </Card>
      ) : (
        <>
          <Card tint={color.paper2}>
            <Muted>Spent in {fy.label}</Muted>
            <Title>{formatRupees(fyTotal)}</Title>
            {byCategory.map((c) => (
              <Row key={c.category} style={styles.between}>
                <Body>
                  {CATEGORY[c.category].label} <Muted>({c.count})</Muted>
                </Body>
                <Mono>{formatRupees(c.total)}</Mono>
              </Row>
            ))}
            {fyTotal === 0 ? <Muted>No bills dated in this financial year yet.</Muted> : null}
          </Card>

          <Heading>By month</Heading>
          <Card>
            {byMonth.map((m) => (
              <Row key={m.month} style={styles.between}>
                <Body>{monthLabel(m.month)}</Body>
                <Mono>{formatRupees(m.total)}</Mono>
              </Row>
            ))}
          </Card>

          <Heading>All bills</Heading>
          <View style={styles.list}>
            {bills.map((b) => (
              <ListItem
                key={b.id}
                icon={CATEGORY[b.category].icon}
                title={b.payee || CATEGORY[b.category].label}
                subtitle={niceDate(b.date) + (b.photo ? ', photo saved' : '')}
                right={<Mono>{formatRupees(b.amount_paise)}</Mono>}
                onPress={() => router.push(`/bill/${b.id}`)}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: 'space-between', flexWrap: 'nowrap' },
  list: { gap: space.md },
});
