import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { GpsSignalLevel } from '../services/gps/trackingStore';
import { Typography } from '../theme/typography';

export interface GpsStatusBadgeProps {
  status: GpsSignalLevel;
  accuracyMeters?: number | null;
}

export const GpsStatusBadge: React.FC<GpsStatusBadgeProps> = ({
  status,
  accuracyMeters,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    if (status === 'searching') {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    } else {
      pulseAnim.setValue(1);
    }

    return () => {
      if (animation) animation.stop();
    };
  }, [status, pulseAnim]);

  const getStatusColor = (): string => {
    switch (status) {
      case 'searching':
        return '#F59E0B'; // Amber
      case 'poor':
        return '#EF4444'; // Red
      case 'good':
        return '#10B981'; // Green
      case 'excellent':
        return '#E6FE55'; // Volt
      case 'disabled':
      case 'offline':
      default:
        return '#71717A'; // Zinc
    }
  };

  const getStatusText = (): string => {
    switch (status) {
      case 'searching':
        return 'Searching GPS...';
      case 'poor':
        return accuracyMeters ? `Poor (±${Math.round(accuracyMeters)}m)` : 'Poor Signal';
      case 'good':
        return accuracyMeters ? `GPS ±${Math.round(accuracyMeters)}m` : 'GPS Fixed';
      case 'excellent':
        return accuracyMeters ? `High Precision (±${Math.round(accuracyMeters)}m)` : 'GPS High Precision';
      case 'disabled':
        return 'GPS Off';
      case 'offline':
        return 'Simulation / Offline';
    }
  };

  const color = getStatusColor();

  return (
    <View style={styles.badge}>
      <Animated.View
        style={[
          styles.dot,
          {
            backgroundColor: color,
            opacity: status === 'searching' ? pulseAnim : 1,
          },
        ]}
      />
      <Text style={[styles.text, { color }]}>{getStatusText()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: 'rgba(24, 25, 29, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  text: {
    fontSize: 11,
    fontFamily: Typography.fontSansSemiBold,
    letterSpacing: 0.2,
  },
});
