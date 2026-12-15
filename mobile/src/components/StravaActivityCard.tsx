import { Heart, MessageCircle, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatDistance, formatDurationCompact, formatPace } from '../data/runnerData';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { ActivityRecord, AppSettings, RunnerRoute } from '../types';
import { RouteThumbnail } from './RouteThumbnail';

interface StravaActivityCardProps {
  activity: ActivityRecord;
  route: RunnerRoute;
  settings: AppSettings;
  colors: ThemeColors;
  athleteName?: string;
  onPress: () => void;
  onShare?: () => void;
}

export const StravaActivityCard: React.FC<StravaActivityCardProps> = ({
  activity,
  route,
  settings,
  colors,
  athleteName = 'You',
  onPress,
  onShare,
}) => {
  const [kudosCount, setKudosCount] = useState(activity.durationSec > 1800 ? 5 : 2);
  const [hasKudoed, setHasKudoed] = useState(false);

  const toggleKudos = () => {
    if (hasKudoed) {
      setKudosCount((prev) => Math.max(0, prev - 1));
      setHasKudoed(false);
    } else {
      setKudosCount((prev) => prev + 1);
      setHasKudoed(true);
    }
  };

  const paceSec = activity.distanceKm > 0 ? activity.durationSec / activity.distanceKm : 0;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.cardSurface,
          borderColor: colors.hairlineBorder,
        },
      ]}
    >
      {/* 1. Athlete Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.athleteInfo}>
          <View style={[styles.avatar, { backgroundColor: '#E6FE55' }]}>
            <Text style={styles.avatarText}>{athleteName.slice(0, 2).toUpperCase()}</Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={[styles.athleteName, { color: colors.textMain }]}>{athleteName}</Text>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {activity.sport} · {activity.dateLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. Title & Notes */}
      <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
        <Text style={[styles.title, { color: colors.textMain }]}>{activity.title}</Text>
        {Boolean(activity.notes) && (
          <Text style={[styles.notes, { color: colors.textSecondary }]} numberOfLines={2}>
            {activity.notes}
          </Text>
        )}
      </TouchableOpacity>

      {/* 3. Metrics Row */}
      <View style={[styles.metricsRow, { borderColor: colors.hairlineBorder }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Distance</Text>
          <Text style={[styles.metricVal, { color: colors.textMain }]}>
            {formatDistance(activity.distanceKm, settings.unit)}{' '}
            <Text style={styles.metricUnit}>{settings.unit}</Text>
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Pace</Text>
          <Text style={[styles.metricVal, { color: colors.textMain }]}>
            {formatPace(paceSec, settings.unit)}{' '}
            <Text style={styles.metricUnit}>/{settings.unit}</Text>
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Time</Text>
          <Text style={[styles.metricVal, { color: colors.textMain }]}>
            {formatDurationCompact(activity.durationSec)}
          </Text>
        </View>
      </View>

      {/* 4. Route Map Thumbnail */}
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.thumbnailWrapper}>
        <RouteThumbnail points={route.points} height={140} isDark={colors.isDark} />
      </TouchableOpacity>

      {/* 5. Kudos & Social Footer */}
      <View style={[styles.footerRow, { borderColor: colors.hairlineBorder }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={toggleKudos}
          style={styles.actionBtn}
          accessibilityLabel="Give kudos"
        >
          <Heart
            size={18}
            color={hasKudoed ? '#EF4444' : colors.textSecondary}
            fill={hasKudoed ? '#EF4444' : 'transparent'}
          />
          <Text
            style={[
              styles.actionCount,
              { color: hasKudoed ? '#EF4444' : colors.textSecondary },
            ]}
          >
            {kudosCount} {kudosCount === 1 ? 'Kudo' : 'Kudos'}
          </Text>
        </TouchableOpacity>

        {Boolean(onShare) && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onShare}
            style={styles.actionBtn}
            accessibilityLabel="Export GPX"
          >
            <Share2 size={16} color={colors.textSecondary} />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>Export GPX</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  athleteInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#111214',
    fontFamily: Typography.fontSansBold,
    fontSize: 13,
  },
  metaCol: {
    gap: 2,
  },
  athleteName: {
    fontFamily: Typography.fontSansBold,
    fontSize: 14,
  },
  dateText: {
    fontFamily: Typography.fontSansMedium,
    fontSize: 11,
  },
  title: {
    fontFamily: Typography.fontSansBold,
    fontSize: 18,
    marginTop: 2,
  },
  notes: {
    fontFamily: Typography.fontSans,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  metricItem: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  metricVal: {
    fontFamily: Typography.fontDisplay,
    fontSize: 19,
    fontWeight: '800',
  },
  metricUnit: {
    fontSize: 11,
    fontFamily: Typography.fontSansBold,
  },
  thumbnailWrapper: {
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  actionCount: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
});
