// Doctor summary: a preview of what goes on the one-page PDF, and a button to share it.
import { router } from 'expo-router';
import { useState } from 'react';
import { Body, Button, Card, ErrorNote, Heading, Loading, Mono, Muted, Screen } from '../components/ui';
import { niceDate } from '../lib/format';
import { timesText } from '../lib/labels';
import { loadSummary, shareSummary } from '../lib/summary';
import { color } from '../lib/theme';
import { useData } from '../lib/useData';

export default function SummaryScreen() {
  const { data, error } = useData(loadSummary);
  const [busy, setBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  if (error) return <Screen><ErrorNote message={error} /></Screen>;
  if (!data) return <Loading />;
  const p = data.profile;
  const missing = !p?.name || !p?.allergies;

  async function share() {
    setBusy(true);
    setShareError(null);
    try {
      await shareSummary(data!);
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Could not make the PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Muted>One page for a new doctor: who he is, what he takes, and his recent results.</Muted>
      {missing ? (
        <Card tint={color.morning}>
          <Body>His name or allergies are empty. Doctors always ask about allergies.</Body>
          <Button kind="secondary" label="Fill in about him" onPress={() => router.push('/profile')} />
        </Card>
      ) : null}

      <Card>
        <Heading>{p?.name || 'Name not set'}</Heading>
        <Body>Allergies: {p?.allergies || 'not recorded'}</Body>
        <Body>Conditions: {p?.conditions || 'not recorded'}</Body>
      </Card>

      <Card>
        <Heading>Current medicines ({data.medicines.length})</Heading>
        {data.medicines.length === 0 ? <Muted>None recorded.</Muted> : null}
        {data.medicines.map((m) => (
          <Body key={m.id}>
            {m.name}
            {m.dose ? <Mono>{` ${m.dose}`}</Mono> : null}
            {`, ${timesText(m)}`}
          </Body>
        ))}
      </Card>

      <Card>
        <Heading>Recent readings</Heading>
        {data.readings.length === 0 ? <Muted>None recorded.</Muted> : null}
        {data.readings.map((r) => (
          <Body key={r.id}>
            {r.title}: <Mono>{r.value}</Mono> ({niceDate(r.date)})
          </Body>
        ))}
      </Card>

      {shareError ? <ErrorNote message={shareError} /> : null}
      <Button label="Share as PDF" icon="share-outline" onPress={share} busy={busy} />
    </Screen>
  );
}
