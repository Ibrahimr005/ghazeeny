// Ghazeeny Design System — Nile Green & Gold palette
// Premium health app for the Egyptian market.
// Deep Nile green conveys trust, health, nature.
// Egyptian gold conveys celebration and premium tier.
export const Colors = {
  // Brand greens
  primary: '#1B5E3B',
  primaryDark: '#0D3D22',
  primaryLight: '#E8F5EE',
  primaryMid: '#2D7A52',

  // Egyptian gold accent (premium / highlights)
  accent: '#C8971A',
  accentLight: '#FDF4DC',

  // Surfaces
  background: '#F5F8F5',
  surface: '#FFFFFF',
  surfaceElevated: '#FDFCF9',

  // Text hierarchy
  ink: '#111C14',
  inkSecondary: '#4D6355',
  inkTertiary: '#8FA396',

  // Borders & lines
  line: '#DDE8DF',

  // Semantic
  danger: '#C0392B',
  warning: '#E67E22',
  info: '#1565C0',
  success: '#1B5E3B',

  // Macro colors (charts)
  macroProtein: '#1565C0',
  macroCarbs: '#E67E22',
  macroFat: '#7B3FA0',

  // Premium tier badge
  premium: '#C8971A',
  premiumLight: '#FDF4DC',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
  screenX: 20,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
} as const;

export const Shadow = {
  sm: {
    shadowColor: '#111C14',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  md: {
    shadowColor: '#111C14',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  lg: {
    shadowColor: '#111C14',
    shadowOpacity: 0.10,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  xl: {
    shadowColor: '#111C14',
    shadowOpacity: 0.14,
    shadowRadius: 36,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
} as const;

export const Type = {
  display: { fontSize: 34, fontWeight: '700' as const, lineHeight: 40, letterSpacing: -0.6 },
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34, letterSpacing: -0.4 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28, letterSpacing: -0.2 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 26 },
  bodyStrong: { fontSize: 16, fontWeight: '600' as const, lineHeight: 26 },
  small: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16, letterSpacing: 0.3 },
} as const;
