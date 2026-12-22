// Shared building blocks. Screens only combine these, so every button, field
// and card looks and behaves the same everywhere.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableStateCallbackType,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color, font, radius, size, space } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// RN-web also reports mouse hover; native only reports "pressed".
// (Keyboard focus rings on web come from :focus-visible CSS in _layout.tsx.)
type PressState = PressableStateCallbackType & { hovered?: boolean };

// ---------- layout ----------

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screenInner} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={styles.screenInner}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: string }) {
  return <View style={[styles.card, tint ? { backgroundColor: tint, borderColor: tint } : null, style]}>{children}</View>;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

// ---------- text ----------

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title} accessibilityRole="header">{children}</Text>;
}

export function Heading({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.heading, style]} accessibilityRole="header">{children}</Text>;
}

export function Body({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text style={[styles.body, style]} numberOfLines={numberOfLines}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

// Times and doses in a monospace face, like a pharmacy label.
export function Mono({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.mono, style]}>{children}</Text>;
}

// ---------- controls ----------

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'quiet';
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = 'primary', icon, disabled, busy, style }: ButtonProps) {
  const fg = kind === 'primary' ? color.accentInk : kind === 'danger' ? color.danger : color.accentDeep;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={(state: PressState) => [
        styles.button,
        styles[`button_${kind}`],
        state.hovered && !disabled && styles[`button_${kind}_hover`],
        state.pressed && styles[`button_${kind}_pressed`],
        (disabled || busy) && styles.disabled,
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={22} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

// A whole row you can tap (list items that open a detail screen).
export function ListItem({
  title,
  subtitle,
  right,
  onPress,
  icon,
  tint,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  icon?: IconName;
  tint?: string;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      disabled={!onPress}
      style={(state: PressState) => [
        styles.listItem,
        state.hovered && onPress && styles.listItemHover,
        state.pressed && styles.listItemPressed,
      ]}
    >
      {icon ? (
        <View style={[styles.iconTile, tint ? { backgroundColor: tint } : null]} aria-hidden>
          <Ionicons name={icon} size={22} color={color.ink2} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={styles.listTitle}>{title}</Text>
        {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
      </View>
      {right}
      {onPress ? <Ionicons name="chevron-forward" size={20} color={color.muted} aria-hidden /> : null}
    </Pressable>
  );
}

// A big tick box: used for "taken" doses and "eaten" meals.
export function CheckRow({
  checked,
  onToggle,
  title,
  detail,
  leading,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  detail?: string;
  leading?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      onPress={onToggle}
      style={(state: PressState) => [
        styles.checkRow,
        checked && styles.checkRowOn,
        state.hovered && styles.listItemHover,
        state.pressed && styles.listItemPressed,
      ]}
    >
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Ionicons name="checkmark" size={24} color={color.accentInk} /> : null}
      </View>
      {leading}
      <View style={styles.flex}>
        <Text style={[styles.listTitle, checked && styles.checkedText]}>{title}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

// ---------- forms ----------

type FieldProps = TextInputProps & { label: string; error?: string | null; hint?: string; mono?: boolean };

export function Field({ label, error, hint, mono, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        spellCheck={mono ? false : undefined}
        autoCorrect={mono ? false : undefined}
        style={[styles.input, mono && styles.inputMono, input.multiline && styles.inputMulti, error ? styles.inputError : null, style]}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

// Pick one (or several) from a short list, shown as big pills.
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  multi,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
  multi?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips} accessibilityRole={multi ? undefined : 'radiogroup'}>
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <Pressable
              key={o.value}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              accessibilityState={multi ? { checked: on } : { selected: on }}
              accessibilityLabel={o.label}
              onPress={() => {
                if (!multi) return onChange([o.value]);
                onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value]);
              }}
              style={(state: PressState) => [
                styles.chip,
                on && styles.chipOn,
                state.hovered && !on && styles.listItemHover,
                      ]}
            >
              {on ? <Ionicons name="checkmark" size={18} color={color.accentInk} /> : null}
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PhotoBox({ uri, label }: { uri: string; label: string }) {
  return <Image source={{ uri }} style={styles.photo} resizeMode="cover" accessibilityLabel={label} />;
}

// ---------- states ----------

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon} aria-hidden>
        <Ionicons name={icon} size={30} color={color.accentDeep} />
      </View>
      <Text style={styles.heading}>{title}</Text>
      <Text style={[styles.muted, styles.center]}>{text}</Text>
      {action}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={color.accent} />
    </View>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <View style={styles.errorNote} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={22} color={color.danger} aria-hidden />
      <Text style={[styles.body, styles.flex]}>{message}</Text>
    </View>
  );
}

// "Are you sure?" that works on phone and web (Alert buttons don't exist on web).
export function confirm(title: string, message: string, okLabel = 'Delete'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

// ---------- styles ----------

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  screen: { flex: 1, backgroundColor: color.paper },
  screenInner: { padding: space.lg, paddingBottom: space.xxl * 2, gap: space.lg, width: '100%', maxWidth: 720, alignSelf: 'center' },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.rule,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },

  title: { fontFamily: font.display, fontSize: size.display, color: color.ink, letterSpacing: -0.8, lineHeight: size.display * 1.1 },
  heading: { fontFamily: font.display, fontSize: size.large, color: color.ink, letterSpacing: -0.3 },
  body: { fontFamily: font.body, fontSize: size.body, color: color.ink, lineHeight: size.body * 1.45 },
  muted: { fontFamily: font.body, fontSize: size.label, color: color.muted, lineHeight: size.label * 1.4 },
  mono: { fontFamily: font.mono, fontSize: size.body, color: color.ink2 },

  button: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderWidth: 1.5,
  },
  button_primary: { backgroundColor: color.accent, borderColor: color.accent },
  button_primary_hover: { backgroundColor: color.accentDeep, borderColor: color.accentDeep },
  button_primary_pressed: { backgroundColor: color.accentDeep, borderColor: color.accentDeep, transform: [{ scale: 0.98 }] },
  button_secondary: { backgroundColor: color.surface, borderColor: color.accent },
  button_secondary_hover: { backgroundColor: color.paper2 },
  button_secondary_pressed: { backgroundColor: color.paper2, transform: [{ scale: 0.98 }] },
  button_danger: { backgroundColor: color.surface, borderColor: color.danger },
  button_danger_hover: { backgroundColor: color.dangerSoft },
  button_danger_pressed: { backgroundColor: color.dangerSoft, transform: [{ scale: 0.98 }] },
  button_quiet: { backgroundColor: 'transparent', borderColor: 'transparent' },
  button_quiet_hover: { backgroundColor: color.paper2 },
  button_quiet_pressed: { backgroundColor: color.paper2 },
  buttonText: { fontFamily: font.bodyBold, fontSize: size.body },
  disabled: { opacity: 0.5 },

  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    borderRadius: radius.control,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.rule,
  },
  listItemHover: { backgroundColor: color.paper2 },
  listItemPressed: { backgroundColor: color.paper2 },
  listTitle: { fontFamily: font.bodyMedium, fontSize: size.body, color: color.ink },
  iconTile: { width: 44, height: 44, borderRadius: radius.control, backgroundColor: color.paper2, alignItems: 'center', justifyContent: 'center' },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    padding: space.md,
    borderRadius: radius.control,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.rule,
  },
  checkRowOn: { backgroundColor: color.paper2, borderColor: color.accentSoft },
  checkBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: color.muted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  checkBoxOn: { backgroundColor: color.accent, borderColor: color.accent },
  checkedText: { color: color.ink2 },

  field: { gap: space.xs },
  label: { fontFamily: font.bodyMedium, fontSize: size.label, color: color.ink2 },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: color.rule,
    borderRadius: radius.control,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: color.surface,
    fontFamily: font.body,
    fontSize: size.body,
    color: color.ink,
  },
  inputMono: { fontFamily: font.mono },
  inputMulti: { minHeight: 110, textAlignVertical: 'top', paddingTop: space.md },
  inputError: { borderColor: color.danger },
  error: { fontFamily: font.bodyMedium, fontSize: size.small, color: color.danger },
  hint: { fontFamily: font.body, fontSize: size.small, color: color.muted },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: color.rule,
    backgroundColor: color.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.bodyMedium, fontSize: size.label, color: color.ink },
  chipTextOn: { color: color.accentInk },

  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card, backgroundColor: color.paper2 },

  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl, paddingHorizontal: space.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: color.paper2, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  loading: { flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center' },
  errorNote: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    padding: space.md,
    borderRadius: radius.control,
    backgroundColor: color.dangerSoft,
  },
});
