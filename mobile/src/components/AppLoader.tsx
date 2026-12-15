import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { ThemeColors } from '../theme/colors';
import { Typography } from '../theme/typography';

interface AppLoaderProps {
  colors: ThemeColors;
  onComplete: () => void;
}

export default function AppLoader({ colors, onComplete }: AppLoaderProps) {
  const [progressPercent, setProgressPercent] = useState(0);
  const animProgress = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animate progress smoothly over 1350ms with ease-out cubic curve
    const listenerId = animProgress.addListener(({ value }) => {
      setProgressPercent(Math.round(value * 100));
    });

    Animated.timing(animProgress, {
      toValue: 1,
      duration: 1350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      // Fade out and scale up slightly on complete
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1.03,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          onComplete();
        });
      }, 120);
    });

    return () => {
      animProgress.removeListener(listenerId);
    };
  }, [animProgress, fadeAnim, scaleAnim, onComplete]);

  const progressBarWidth = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          backgroundColor: colors.canvas,
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
      pointerEvents="auto"
    >
      {/* Brand Lockup */}
      <View style={styles.brandContainer}>
        <View style={styles.brandRow}>
          <Text style={[styles.wordmark, { color: colors.textMain }]}>TRACK</Text>
          <Svg width={48} height={34} viewBox="0 0 28 20" fill="none" style={styles.trackSvg}>
            <Rect
              x={1.5}
              y={1.5}
              width={25}
              height={17}
              rx={8.5}
              stroke={colors.textMain}
              strokeOpacity={0.22}
              strokeWidth={2.2}
            />
            <Rect
              x={5.5}
              y={5.5}
              width={17}
              height={9}
              rx={4.5}
              stroke={colors.volt}
              strokeWidth={2}
            />
          </Svg>
        </View>

        {/* Tagline */}
        <Text style={[styles.subtext, { color: colors.textSecondary }]}>
          ATHLETIC PERFORMANCE
        </Text>

        {/* Progress Bar Container */}
        <View style={[styles.progressTrack, { backgroundColor: colors.isDark ? '#1C1E22' : '#E4E6EA' }]}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                backgroundColor: colors.volt,
                width: progressBarWidth,
              },
            ]}
          />
        </View>

        {/* Tabular Percentage */}
        <Text style={[styles.percentageText, { color: colors.textMuted }]}>
          {progressPercent}%
        </Text>
      </View>
    </Animated.View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width,
    height,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  brandContainer: {
    width: '100%',
    maxWidth: 260,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontFamily: Typography.fontDisplay,
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  trackSvg: {
    marginLeft: 12,
  },
  subtext: {
    fontFamily: Typography.fontSansSemiBold,
    fontSize: 10,
    letterSpacing: 2.2,
    marginTop: 8,
    textTransform: 'uppercase',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 9999,
    overflow: 'hidden',
    marginTop: 28,
  },
  progressBar: {
    height: '100%',
    borderRadius: 9999,
  },
  percentageText: {
    fontFamily: Typography.fontMono,
    fontSize: 12,
    marginTop: 10,
    fontVariant: ['tabular-nums'],
  },
});
