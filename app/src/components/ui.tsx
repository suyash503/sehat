// Shared building blocks. Screens only combine these, so every button, field
// and card looks and behaves the same everywhere.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, Fragment, isValidElement, type ComponentProps, type ReactNode } from 'react';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font, radius, shadow, size, space } from '../lib/theme';
import { Ridge } from './Ridge';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// RN-web also reports mouse hover; native only reports "pressed".
// (Keyboard focus rings on web come from :focus-visible CSS in _layout.tsx.)
type PressState = PressableStateCallbackType & { hovered?: boolean };

// ---------- layout ----------

// A screen. Tab screens pass a title (shown large at the top, under the status bar);
// pushed screens get their title from the navigation header instead.
// `mountains` puts the title on a sky band with the Kumaon ridge below it (Today only).
export function Screen({
  children,
  title,
  subtitle,
  action,
  mountains,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  mountains?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const head = title ? (
    <View style={styles.screenHead}>
      <View style={styles.flex}>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {action}
    </View>
  ) : null;

  if (mountains) {
    return (
      <View style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollEnd}>
          <View style={[styles.sky, { paddingTop: insets.top + space.md }]}>
            <View style={styles.skyInner}>{head}</View>
            <Ridge height={120} />
          </View>
          <View style={[styles.screenInner, styles.underRidge]}>{children}</View>
        </ScrollView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={title ? ['top', 'left', 'right'] : ['left', 'right']}>
      <ScrollView contentContainerStyle={styles.screenInner} keyboardShouldPersistTaps="handled">
        {head}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: string }) {
  return <View style={[styles.card, tint ? { backgroundColor: tint, boxShadow: 'none' } : null, style]}>{children}</View>;
}

// A list of rows inside one card, with thin lines between them.
export function Group({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.group}>
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {i > 0 ? <View style={styles.divider} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

// A section heading with an optional small action on the right ("Edit plan").
export function Section({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      {action}
    </View>
  );
}

// ---------- text ----------

export function Heading({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.heading, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text style={[styles.body, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

// Numbers that line up (times, amounts): same font, fixed-width digits.
export function Num({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.num, style]}>{children}</Text>;
}

// ---------- controls ----------

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'quiet' | 'danger';
  small?: boolean;
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = 'primary', small, icon, disabled, busy, style }: ButtonProps) {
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
        small && styles.buttonSmall,
        styles[`button_${kind}`],
        state.hovered && !disabled && styles[`button_${kind}_hover`],
        state.pressed && styles[`button_${kind}_hover`],
        state.pressed && styles.pressed,
        (disabled || busy) && styles.disabled,
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={small ? 18 : 22} color={fg} aria-hidden /> : null}
      <Text style={[styles.buttonText, small && styles.buttonTextSmall, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

// A round icon-only button (settings). Always has a spoken label.
export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={(state: PressState) => [styles.iconButton, (state.hovered || state.pressed) && styles.iconButtonOn]}
    >
      <Ionicons name={icon} size={24} color={color.ink2} aria-hidden />
    </Pressable>
  );
}

// A row you can tap (opens a detail screen). Put several inside <Group>.
export function ListItem({
  title,
  subtitle,
  right,
  onPress,
  icon,
  tint,
  iconColor,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  icon?: IconName;
  tint?: string;
  iconColor?: string;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      disabled={!onPress}
      style={(state: PressState) => [styles.listItem, onPress && (state.hovered || state.pressed) && styles.rowOn]}
    >
      {icon ? (
        <View style={[styles.iconTile, tint ? { backgroundColor: tint } : null]} aria-hidden>
          <Ionicons name={icon} size={22} color={iconColor ?? color.accentDeep} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={styles.listTitle}>{title}</Text>
        {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
      </View>
      {right}
      {onPress ? <Ionicons name="chevron-forward" size={20} color={color.lineStrong} aria-hidden /> : null}
    </Pressable>
  );
}

// A big round tick: "taken" doses and "eaten" meals. Put several inside <Group>.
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
      style={(state: PressState) => [styles.listItem, (state.hovered || state.pressed) && styles.rowOn]}
    >
      {leading}
      <View style={styles.flex}>
        <Text style={[styles.listTitle, checked && styles.checkedText]}>{title}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Ionicons name="checkmark" size={22} color={color.accentInk} aria-hidden /> : null}
      </View>
    </Pressable>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <View style={[styles.progressFill, { width: `${pct}%` }]} />
    </View>
  );
}

// ---------- forms ----------

type FieldProps = TextInputProps & { label: string; error?: string | null; hint?: string; numeric?: boolean };

export function Field({ label, error, hint, numeric, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        spellCheck={numeric ? false : undefined}
        autoCorrect={numeric ? false : undefined}
        style={[styles.input, numeric && styles.num, input.multiline && styles.inputMulti, error ? styles.inputError : null, style]}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

// Pick one (or several) from a short list, shown as pills.
// `even` makes them share the row equally (used for the 7 weekdays).
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  multi,
  even,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
  multi?: boolean;
  even?: boolean;
}) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.chips, even && styles.chipsEven]} accessibilityRole={multi ? undefined : 'radiogroup'}>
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
                even && styles.chipEven,
                on && styles.chipOn,
                !on && (state.hovered || state.pressed) && styles.chipHover,
              ]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]} numberOfLines={1}>
                {o.label}
              </Text>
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
        <Ionicons name={icon} size={28} color={color.accentDeep} />
      </View>
      <Text style={[styles.heading, styles.center]}>{title}</Text>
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
export function confirm(title: string, message: string, okLabel: string, cancelLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
      { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

// ---------- styles ----------

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  screen: { flex: 1, backgroundColor: color.bg },
  screenInner: { padding: space.lg, paddingBottom: space.xxl * 2, gap: space.lg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  scrollEnd: { paddingBottom: space.xxl * 2 },
  sky: { backgroundColor: color.sky },
  skyInner: { paddingHorizontal: space.lg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  underRidge: { paddingTop: 0, paddingBottom: 0, marginTop: -space.md },
  screenHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.sm, paddingBottom: space.xs },
  title: { fontFamily: font.bold, fontSize: size.display, color: color.ink, lineHeight: size.display * 1.25 },
  subtitle: { fontFamily: font.medium, fontSize: size.label, color: color.muted, lineHeight: size.label * 1.4 },

  card: { backgroundColor: color.surface, borderRadius: radius.card, padding: space.lg, gap: space.md, boxShadow: shadow },
  group: { backgroundColor: color.surface, borderRadius: radius.card, overflow: 'hidden', boxShadow: shadow },
  divider: { height: 1, backgroundColor: color.line, marginLeft: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, marginTop: space.sm, marginBottom: -space.xs },

  heading: { fontFamily: font.bold, fontSize: size.large, color: color.ink, lineHeight: size.large * 1.35 },
  body: { fontFamily: font.regular, fontSize: size.body, color: color.ink, lineHeight: size.body * 1.5 },
  muted: { fontFamily: font.regular, fontSize: size.label, color: color.muted, lineHeight: size.label * 1.45 },
  num: { fontFamily: font.semibold, fontVariant: ['tabular-nums'], color: color.ink2 },

  button: {
    minHeight: 54,
    paddingHorizontal: space.xl,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonSmall: { minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.pill },
  button_primary: { backgroundColor: color.accent },
  button_primary_hover: { backgroundColor: color.accentDeep },
  button_soft: { backgroundColor: color.accentSoft },
  button_soft_hover: { backgroundColor: color.accentSoftHover },
  button_quiet: { backgroundColor: 'transparent', paddingHorizontal: space.md },
  button_quiet_hover: { backgroundColor: color.accentSoft },
  button_danger: { backgroundColor: color.dangerSoft },
  button_danger_hover: { backgroundColor: color.dangerSoftHover },
  pressed: { transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: font.semibold, fontSize: size.body, lineHeight: size.body * 1.3 },
  buttonTextSmall: { fontSize: size.label },
  disabled: { opacity: 0.5 },

  iconButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, boxShadow: shadow },
  iconButtonOn: { backgroundColor: color.accentSoft },

  listItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 68, paddingVertical: space.md, paddingHorizontal: space.lg },
  rowOn: { backgroundColor: color.sunken },
  listTitle: { fontFamily: font.medium, fontSize: size.body, color: color.ink, lineHeight: size.body * 1.35 },
  iconTile: { width: 42, height: 42, borderRadius: 12, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' },

  checkBox: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { backgroundColor: color.accent, borderColor: color.accent },
  checkedText: { color: color.muted },

  progressTrack: { height: 8, borderRadius: 4, backgroundColor: color.accentSoft, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: color.accent },

  field: { gap: 6 },
  label: { fontFamily: font.medium, fontSize: size.label, color: color.ink2 },
  input: {
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    borderRadius: radius.control,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: color.surface,
    fontFamily: font.regular,
    fontSize: size.body,
    color: color.ink,
  },
  inputMulti: { minHeight: 110, textAlignVertical: 'top', paddingTop: space.md },
  inputError: { borderColor: color.danger },
  error: { fontFamily: font.medium, fontSize: size.small, color: color.danger },
  hint: { fontFamily: font.regular, fontSize: size.small, color: color.muted },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chipsEven: { flexWrap: 'nowrap', gap: 6 },
  chip: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipEven: { flex: 1, paddingHorizontal: 2, minWidth: 0 },
  chipHover: { backgroundColor: color.sunken },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: size.label, color: color.ink },
  chipTextOn: { color: color.accentInk },

  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.control, backgroundColor: color.sunken },

  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl, paddingHorizontal: space.md },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  loading: { flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: color.bg },
  errorNote: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', padding: space.md, borderRadius: radius.control, backgroundColor: color.dangerSoft },
});
