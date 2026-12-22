// Settings: language, my details, and a plain note on where the data lives.
import { router } from 'expo-router';
import { Card, Choice, Group, ListItem, Muted, Screen, Section } from '../components/ui';
import type { Lang } from '../lib/i18n';
import { DICTS } from '../lib/i18n';
import { useT } from '../lib/lang';

export default function SettingsScreen() {
  const { t, lang, setLang } = useT();
  return (
    <Screen>
      <Section title={t.settings.language} />
      <Card>
        <Choice<Lang>
          even
          options={[
            { value: 'hi', label: DICTS.hi.langName },
            { value: 'en', label: DICTS.en.langName },
          ]}
          value={[lang]}
          onChange={(v) => setLang(v[0])}
        />
      </Card>

      <Group>
        <ListItem icon="person-outline" title={t.settings.myDetails} subtitle={t.settings.myDetailsText} onPress={() => router.push('/profile')} />
        <ListItem icon="share-outline" title={t.history.summaryTitle} subtitle={t.history.summaryText} onPress={() => router.push('/summary')} />
      </Group>

      <Muted>{t.settings.privacy}</Muted>
      <Muted>{t.settings.version}</Muted>
    </Screen>
  );
}
