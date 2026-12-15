import React from 'react';
import { Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';

interface BrandHeaderProps {
  colors: ThemeColors;
  onPress: () => void;
}

export default function BrandHeader({ colors, onPress }: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0
  );

  return (
    <View style={[styles.container, { paddingTop: topInset > 0 ? topInset + 6 : 14 }]}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Track Home"
      >
        <Text style={[styles.wordmark, { color: colors.textMain }]}>TRACK</Text>
        <Svg width={28} height={20} viewBox="0 0 28 20" fill="none" style={styles.trackIcon}>
          <Rect
            x={1.5}
            y={1.5}
            width={25}
            height={17}
            rx={8.5}
            stroke={colors.textMain}
            strokeWidth={2.2}
          />
          <Rect
            x={5.5}
            y={5.5}
            width={17}
            height={9}
            rx={4.5}
            stroke={colors.textMain}
            strokeWidth={1.8}
          />
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: Spacing.screenHorizontal,
    paddingBottom: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  wordmark: {
    fontFamily: Typography.fontDisplay,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  trackIcon: {
    marginLeft: 10,
  },
});
