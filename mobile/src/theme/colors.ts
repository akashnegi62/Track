export const Palette = {
  // Brand accents
  volt: '#E6FE55',
  voltHover: '#D6EE42',
  voltGradientStart: '#ECFF75',
  voltGradientEnd: '#D4EC3D',
  accessibleTextLight: '#4A6300',
  accessibleTextDark: '#E6FE55',

  // Obsidian and Dark canvas
  obsidian: '#111214',
  surfaceDark: '#141518',
  surfaceDarkElevated: '#1B1C20',
  surfaceDarkBorder: 'rgba(255, 255, 255, 0.08)',
  surfaceDarkBorderStrong: 'rgba(255, 255, 255, 0.12)',

  // Light canvas
  canvasLight: '#F4F5F7',
  surfaceLight: '#FFFFFF',
  surfaceLightElevated: '#F9FAFB',
  surfaceLightBorder: 'rgba(17, 18, 20, 0.08)',
  surfaceLightBorderZinc: '#E4E4E7', // zinc-200

  // Neutrals / Zinc scale
  zinc100: '#F4F4F5',
  zinc200: '#E4E4E7',
  zinc300: '#D4D4D8',
  zinc400: '#A1A1AA',
  zinc500: '#71717A',
  zinc600: '#52525B',
  zinc700: '#3F3F46',
  zinc800: '#27272A',
  zinc900: '#18181B',

  // Map theme tokens
  mapDark: {
    bg: '#141518',
    water: '#171A1E',
    block: '#191B1F',
    street: '#23262C',
    majorStreet: '#2B2F37',
  },
  mapLight: {
    bg: '#ECEEF2',
    water: '#DFE5ED',
    block: '#E2E5EB',
    street: '#CFD5DF',
    majorStreet: '#BCC4D0',
  },
  mapHighContrastDark: {
    bg: '#0B0C0E',
    water: '#161B22',
    block: '#1D2026',
    street: '#2F343D',
    majorStreet: '#3C424E',
  },
  mapHighContrastLight: {
    bg: '#E4E7EC',
    water: '#D4DCE6',
    block: '#D5DAE2',
    street: '#B8C0CC',
    majorStreet: '#9AA5B5',
  },
};

export interface ThemeColors {
  isDark: boolean;
  canvas: string;
  textMain: string;
  textSecondary: string;
  textMuted: string;
  cardSurface: string;
  glassBg: string;
  glassBorder: string;
  hairlineBorder: string;
  volt: string;
  voltHover: string;
  voltGradient: [string, string];
  accentText: string;
  dockBg: string;
  dockBorder: string;
  inputBg: string;
  inputBorder: string;
  chipInactiveBg: string;
  chipInactiveText: string;
}

export function getThemeColors(theme: 'dark' | 'light'): ThemeColors {
  const isDark = theme === 'dark';
  return {
    isDark,
    canvas: isDark ? Palette.obsidian : Palette.canvasLight,
    textMain: isDark ? '#FFFFFF' : Palette.obsidian,
    textSecondary: isDark ? Palette.zinc400 : Palette.zinc600,
    textMuted: isDark ? Palette.zinc500 : Palette.zinc500,
    cardSurface: isDark ? Palette.surfaceDark : Palette.surfaceLight,
    glassBg: isDark ? 'rgba(36, 38, 43, 0.88)' : 'rgba(255, 255, 255, 0.92)',
    glassBorder: isDark ? Palette.surfaceDarkBorder : Palette.surfaceLightBorder,
    hairlineBorder: isDark ? Palette.surfaceDarkBorder : Palette.zinc200,
    volt: Palette.volt,
    voltHover: Palette.voltHover,
    voltGradient: [Palette.voltGradientStart, Palette.voltGradientEnd],
    accentText: isDark ? Palette.accessibleTextDark : Palette.accessibleTextLight,
    dockBg: isDark ? 'rgba(24, 25, 29, 0.94)' : 'rgba(255, 255, 255, 0.94)',
    dockBorder: isDark ? 'rgba(255, 255, 255, 0.12)' : Palette.zinc200,
    inputBg: isDark ? Palette.obsidian : Palette.surfaceLight,
    inputBorder: isDark ? 'rgba(255, 255, 255, 0.10)' : Palette.zinc200,
    chipInactiveBg: isDark ? Palette.surfaceDark : Palette.surfaceLight,
    chipInactiveText: isDark ? Palette.zinc300 : Palette.zinc700,
  };
}
