// Every colour and font in the app comes from here, so the look stays consistent.
// Palette: hallmark's "Dose" theme (warm paper, green-black ink, one pharmacy green),
// converted from oklch to hex because React Native reads hex reliably.

export const color = {
  paper: '#faf7ef', // app background
  surface: '#ffffff', // cards
  paper2: '#e9f8ef', // light green panel
  ink: '#0c1c16', // main text
  ink2: '#26342f',
  muted: '#54655d', // secondary text (5.9:1 on paper)
  rule: '#cbd6c9', // borders
  accent: '#007948', // buttons, selected, focus
  accentDeep: '#005f3a', // pressed button
  accentSoft: '#a9e8c6', // "done" / ticked
  accentInk: '#f8fdfa', // text on accent
  danger: '#b02b27',
  dangerSoft: '#ffdeda',
  // pill-organiser tints, one per time of day
  morning: '#f2cfaf',
  afternoon: '#eee4b4',
  evening: '#b1dde6',
  night: '#bfcae9',
} as const;

export const font = {
  display: 'SchibstedGrotesk_700Bold',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodyBold: 'InstrumentSans_600SemiBold',
  mono: 'DMMono_400Regular', // times and doses: 08:00, 500 mg
  monoMedium: 'DMMono_500Medium',
} as const;

// Big on purpose: the main user reads at arm's length.
export const size = {
  small: 15,
  label: 16,
  body: 18,
  large: 21,
  title: 26,
  display: 32,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { control: 10, card: 14, pill: 999 } as const;
