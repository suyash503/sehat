// Doctor summary: a preview of what goes on the one-page PDF, and a button to share it.
// The screen follows the app's language; the PDF itself is always English.
import { router } from 'expo-router';
import { useState } from 'react';
import { Body, Button, Card, ErrorNote, Heading, Loading, Muted, Num, Screen } from '../components/ui';
import { dateIn, timesIn } from '../lib/i18n';
import { useT } from '../lib/lang';
import { loadSummary, shareSummary } from '../lib/summary';
import { color } from '../lib/theme';
import { useData } from '../lib/useData';

export default function SummaryScreen() {
  const { t, lang } = useT();
  const { data, error } = useData(loadSummary);
  const [busy, setBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  if (error) return <Screen><ErrorNote message={t.common.loadFailed} /></Screen>;
  if (!data) return <Loading />;
  const p = data.profile;
  const missing = !p?.name || !p?.allergies;

  async function share() {
    setBusy(true);
    setShareError(null);
    try {
      await shareSummary(data!);
    } catch (e) {
      setShareError(e instanceof Error && e.message === 'popup-blocked' ? t.summary.popupBlocked : t.summary.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Muted>{t.summary.intro}</Muted>
      {missing ? (
        <Card tint={color.warnSoft}>
          <Body>{t.summary.missing}</Body>
          <Button kind="soft" label={t.summary.fillIn} onPress={() => router.push('/profile')} />
        </Card>
      ) : null}

      <Card>
        <Heading>{p?.name || t.summary.nameNotSet}</Heading>
        <Body>{`${t.summary.allergies}: ${p?.allergies || t.summary.notRecorded}`}</Body>
        <Body>{`${t.summary.conditions}: ${p?.conditions || t.summary.notRecorded}`}</Body>
      </Card>

      <Card>
        <Heading>{t.summary.current(data.medicines.length)}</Heading>
        {data.medicines.length === 0 ? <Muted>{t.summary.none}</Muted> : null}
        {data.medicines.map((m) => (
          <Body key={m.id}>{[m.name, m.dose, timesIn(t, m)].filter(Boolean).join(', ')}</Body>
        ))}
      </Card>

      <Card>
        <Heading>{t.summary.readings}</Heading>
        {data.readings.length === 0 ? <Muted>{t.summary.none}</Muted> : null}
        {data.readings.map((r) => (
          <Body key={r.id}>
            {`${r.title}: `}
            <Num>{r.value}</Num>
            {` (${dateIn(lang, r.date)})`}
          </Body>
        ))}
      </Card>

      {shareError ? <ErrorNote message={shareError} /> : null}
      <Button label={t.summary.share} icon="share-outline" onPress={share} busy={busy} />
    </Screen>
  );
}
