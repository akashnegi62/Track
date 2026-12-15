import { getThemeColors, ThemeColors } from './colors';
import { Spacing } from './spacing';
import { Typography } from './typography';

export { getThemeColors, Palette, ThemeColors } from './colors';
export { Spacing } from './spacing';
export { Typography } from './typography';

export function createTheme(themeName: 'dark' | 'light') {
  const colors = getThemeColors(themeName);
  return {
    colors,
    spacing: Spacing,
    typography: Typography,
  };
}

export type Theme = ReturnType<typeof createTheme>;
