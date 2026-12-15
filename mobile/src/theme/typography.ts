import { Platform } from 'react-native';

export const Typography = {
  // Display Font (Barlow Condensed / Heavy Condensed uppercase)
  fontDisplay: Platform.select({
    web: '"Barlow Condensed", sans-serif',
    ios: 'BarlowCondensed-ExtraBold',
    android: 'BarlowCondensed-ExtraBold',
    default: '"Barlow Condensed", sans-serif',
  }),
  fontDisplayBold: Platform.select({
    web: '"Barlow Condensed", sans-serif',
    ios: 'BarlowCondensed-Bold',
    android: 'BarlowCondensed-Bold',
    default: '"Barlow Condensed", sans-serif',
  }),

  // Body Font (Plus Jakarta Sans / Sans-Serif)
  fontSans: Platform.select({
    web: '"Plus Jakarta Sans", system-ui, sans-serif',
    ios: 'PlusJakartaSans-Regular',
    android: 'PlusJakartaSans-Regular',
    default: '"Plus Jakarta Sans", system-ui, sans-serif',
  }),
  fontSansMedium: Platform.select({
    web: '"Plus Jakarta Sans", system-ui, sans-serif',
    ios: 'PlusJakartaSans-Medium',
    android: 'PlusJakartaSans-Medium',
    default: '"Plus Jakarta Sans", system-ui, sans-serif',
  }),
  fontSansSemiBold: Platform.select({
    web: '"Plus Jakarta Sans", system-ui, sans-serif',
    ios: 'PlusJakartaSans-SemiBold',
    android: 'PlusJakartaSans-SemiBold',
    default: '"Plus Jakarta Sans", system-ui, sans-serif',
  }),
  fontSansBold: Platform.select({
    web: '"Plus Jakarta Sans", system-ui, sans-serif',
    ios: 'PlusJakartaSans-Bold',
    android: 'PlusJakartaSans-Bold',
    default: '"Plus Jakarta Sans", system-ui, sans-serif',
  }),

  // Telemetry & Numeric (JetBrains Mono / Tabular Numbers)
  fontMono: Platform.select({
    web: '"JetBrains Mono", monospace',
    ios: 'JetBrainsMono-Medium',
    android: 'JetBrainsMono-Medium',
    default: '"JetBrains Mono", monospace',
  }),
  fontMonoBold: Platform.select({
    web: '"JetBrains Mono", monospace',
    ios: 'JetBrainsMono-Bold',
    android: 'JetBrainsMono-Bold',
    default: '"JetBrains Mono", monospace',
  }),
};
