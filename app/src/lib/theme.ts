// Every colour and font in the app comes from here, so the look stays consistent.
// Calm, with a Kumaon feel: a snow-white page, white cards, one deodar-forest green
// for every action, amber (not red) for "running out", red only for delete.

export const color = {
  bg: '#f4f6f3', // app background (snow)
  surface: '#ffffff', // cards
  sunken: '#f1f2ee', // inputs, pressed rows
  ink: '#10201a', // main text (15:1 on white)
  ink2: '#2c3a34',
  muted: '#55665e', // secondary text (5.6:1 on bg)
  line: '#e2e5df', // dividers
  lineStrong: '#c9d0c8', // input borders
  accent: '#17694c', // deodar green: buttons, selected, focus ring
  accentDeep: '#0f5139', // pressed button, links
  accentSoft: '#e2efe8', // soft buttons, ticked rows
  accentSoftHover: '#d0e5da',
  accentInk: '#ffffff', // text on accent
  warn: '#8a5300',
  warnSoft: '#fcf0da',
  danger: '#b02b27',
  dangerSoft: '#fbe6e3',
  dangerSoftHover: '#f6d4cf',
  // time-of-day marks (small icon tiles only, never whole cards)
  morning: '#fdebd3',
  morningInk: '#a5560a',
  afternoon: '#faf1c8',
  afternoonInk: '#7d6200',
  night: '#e4e9f8',
  nightInk: '#3a4d94',
  // the mountain band and the Aipan strip
  sky: '#e5edf0',
  peak: '#c3d2da',
  hill: '#a7c1b5',
  deodar: '#2f5c4a',
  geru: '#a8432a',
} as const;

// Mukta (Ek Type) has Latin and Devanagari in one family, so Hindi and English
// sit at the same size and weight instead of falling back to a system font.
export const font = {
  regular: 'Mukta_400Regular',
  medium: 'Mukta_500Medium',
  semibold: 'Mukta_600SemiBold',
  bold: 'Mukta_700Bold',
} as const;

// Big on purpose: the main user reads at arm's length.
export const size = {
  small: 15,
  label: 16,
  body: 18,
  large: 20,
  title: 24,
  display: 30,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { control: 12, card: 18, pill: 999 } as const;

// One soft shadow for every card (boxShadow works on iOS, Android and web in RN 0.76+).
export const shadow = '0 1px 2px rgba(16, 32, 26, 0.05), 0 6px 20px rgba(16, 32, 26, 0.06)';
