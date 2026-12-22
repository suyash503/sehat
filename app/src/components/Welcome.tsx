// First launch only: choose Hindi or English. Shown in both languages,
// because nothing has been chosen yet. The mountains and the Aipan strip
// are a nod to Kumaon; they carry no information.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DICTS, type Lang } from '../lib/i18n';
import { color, font, size, space } from '../lib/theme';
import { Aipan, Ridge } from './Ridge';
import { Button } from './ui';

export function Welcome({ onChoose }: { onChoose: (l: Lang) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.sky, { paddingTop: insets.top + space.xl }]}>
          <Ridge height={170} />
        </View>

        <View style={styles.inner}>
          <Text style={styles.brand} accessibilityRole="header">
            सेहत
          </Text>
          <Text style={styles.brandEn}>Sehat</Text>
          <Text style={styles.text}>{DICTS.hi.welcome.text}</Text>
          <Text style={styles.text}>{DICTS.en.welcome.text}</Text>

          <View style={styles.choices}>
            <Text style={styles.label}>
              {DICTS.hi.welcome.choose} / {DICTS.en.welcome.choose}
            </Text>
            <Button label={DICTS.hi.langName} onPress={() => onChoose('hi')} />
            <Button kind="soft" label={DICTS.en.langName} onPress={() => onChoose('en')} />
          </View>
        </View>
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom, backgroundColor: color.geru }}>
        <Aipan />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  scroll: { flexGrow: 1 },
  sky: { backgroundColor: color.sky },
  inner: { padding: space.xl, paddingTop: 0, gap: space.sm, width: '100%', maxWidth: 480, alignSelf: 'center' },
  brand: { fontFamily: font.bold, fontSize: 44, color: color.ink, lineHeight: 44 * 1.3 },
  brandEn: { fontFamily: font.medium, fontSize: size.large, color: color.accentDeep, marginTop: -space.sm, marginBottom: space.sm },
  text: { fontFamily: font.regular, fontSize: size.body, color: color.muted, lineHeight: size.body * 1.5 },
  choices: { gap: space.md, marginTop: space.xl },
  label: { fontFamily: font.semibold, fontSize: size.label, color: color.ink2 },
});
