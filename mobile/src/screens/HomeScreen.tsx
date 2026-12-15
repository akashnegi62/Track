import {
  Bell,
  ChevronRight,
  ChevronsRight,
  Flame,
  Footprints,
  Timer,
  TrendingUp,
  User,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AnalyticsChartCard from '../components/AnalyticsChartCard';
import {
  HERO_BANNER_IMAGE,
  formatDistance,
  formatDurationCompact,
  formatPace,
} from '../data/runnerData';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import {
  ActivityRecord,
  AppSettings,
  NotificationItem,
  UserProfile,
} from '../types';

interface HomeScreenProps {
  profile: UserProfile;
  settings: AppSettings;
  activities: ActivityRecord[];
  notifications: NotificationItem[];
  colors: ThemeColors;
  onStartRun: () => void;
  onSelectActivity: (activity: ActivityRecord) => void;
  onOpenProfile: () => void;
  onOpenMaps: () => void;
  onMarkAllRead: () => void;
  onUpdateGoal?: (newGoalKm: number) => void;
}

export default function HomeScreen({
  profile,
  settings,
  activities,
  notifications,
  colors,
  onStartRun,
  onSelectActivity,
  onOpenProfile,
  onOpenMaps,
  onMarkAllRead,
}: HomeScreenProps) {
  const [statRange, setStatRange] = useState<'week' | 'all'>('week');
  const [showNotifications, setShowNotifications] = useState(false);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const statsSummary = useMemo(() => {
    const source = statRange === 'week' ? activities.slice(0, 4) : activities;
    const totalKm = source.reduce((s, a) => s + a.distanceKm, 0);
    const totalSec = source.reduce((s, a) => s + a.durationSec, 0);
    const totalCal = source.reduce((s, a) => s + a.calories, 0);
    const avgPaceSec = totalKm > 0 ? totalSec / totalKm : 0;
    return { totalKm, totalSec, totalCal, avgPaceSec };
  }, [activities, statRange]);

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.screenBottomWithDock }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Athlete Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenProfile}
          style={styles.profileBtn}
          accessibilityLabel="Open Profile"
        >
          <View
            style={[
              styles.avatarFrame,
              {
                borderColor: colors.isDark ? 'rgba(230,254,85,0.5)' : 'rgba(74,99,0,0.45)',
                backgroundColor: colors.isDark ? 'rgba(230,254,85,0.12)' : 'rgba(230,254,85,0.2)',
              },
            ]}
          >
            <User size={20} color={colors.accentText} />
          </View>
          <View style={styles.profileTextWrapper}>
            <Text style={[styles.greetingText, { color: colors.textSecondary }]}>
              {greeting} · {profile.tier}
            </Text>
            <Text style={[styles.athleteName, { color: colors.textMain }]} numberOfLines={1}>
              {profile.name}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Notifications Icon Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setShowNotifications(true)}
          style={[
            styles.bellBtn,
            {
              backgroundColor: colors.glassBg,
              borderColor: colors.glassBorder,
            },
          ]}
          accessibilityLabel="Notifications"
        >
          <Bell size={20} color={colors.textMain} />
          {unreadCount > 0 && (
            <View
              style={[
                styles.unreadDot,
                { backgroundColor: colors.isDark ? colors.volt : colors.accentText },
              ]}
            />
          )}
        </TouchableOpacity>
      </View>

      {/* Notifications Modal / Popover */}
      <Modal
        visible={showNotifications}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.notifPanel,
              {
                backgroundColor: colors.isDark ? '#18191D' : '#FFFFFF',
                borderColor: colors.glassBorder,
              },
            ]}
          >
            <View style={[styles.notifHeader, { borderBottomColor: colors.hairlineBorder }]}>
              <Text style={[styles.notifTitle, { color: colors.textMain }]}>Training Alerts</Text>
              <View style={styles.notifActions}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={onMarkAllRead} style={styles.markReadBtn}>
                    <Text style={[styles.markReadText, { color: colors.accentText }]}>
                      Mark read
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setShowNotifications(false)}
                  style={styles.closeBtn}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.notifList}>
              {notifications.map((item) => (
                <View
                  key={item.id}
                  style={[styles.notifItem, { borderBottomColor: colors.hairlineBorder }]}
                >
                  <View style={styles.notifTextContainer}>
                    <Text
                      style={[
                        styles.notifItemTitle,
                        { color: item.read ? colors.textMuted : colors.textMain },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text style={[styles.notifItemBody, { color: colors.textSecondary }]}>
                      {item.body}
                    </Text>
                  </View>
                  <Text style={[styles.notifTime, { color: colors.textMuted }]}>
                    {item.timeLabel}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. Hero Banner */}
      <View style={styles.heroCard}>
        <Image source={HERO_BANNER_IMAGE} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroScrim} />

        <View style={styles.heroContent}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroBadge}>STEP INTO STRENGTH</Text>
          </View>

          <View style={styles.heroBottomRow}>
            <View style={styles.heroTextCol}>
              <Text style={styles.heroHeadline}>FIND YOUR STRENGTH</Text>
              <Text style={styles.heroDesc}>
                Track your runs, monitor heart-rate zones, and lock in consistent weekly splits.
              </Text>
            </View>

            <View style={styles.heroActionsRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onStartRun}
                style={styles.startRunBtn}
                accessibilityLabel="Start Run"
              >
                <Text style={styles.startRunText}>START RUN</Text>
                <ChevronsRight size={22} color="#111214" strokeWidth={2.8} />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onOpenMaps}
                style={styles.exploreBtn}
                accessibilityLabel="Explore Routes"
              >
                <Text style={styles.exploreText}>Explore Routes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* 3. Run Statistics */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.sectionHeaderContainer}>
          <View style={styles.sectionHeaderTopRow}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Run Statistics</Text>

            {/* Toggle This Week / All Time */}
            <View
              style={[
                styles.toggleGroup,
                {
                  backgroundColor: colors.isDark ? '#111214' : '#F4F4F5',
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setStatRange('week')}
                style={[
                  styles.toggleBtn,
                  statRange === 'week' && { backgroundColor: colors.volt },
                ]}
              >
                <Text
                  style={[
                    styles.toggleBtnText,
                    { color: statRange === 'week' ? '#111214' : colors.textSecondary },
                    statRange === 'week' && styles.boldText,
                  ]}
                >
                  This Week
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setStatRange('all')}
                style={[
                  styles.toggleBtn,
                  statRange === 'all' && { backgroundColor: colors.volt },
                ]}
              >
                <Text
                  style={[
                    styles.toggleBtnText,
                    { color: statRange === 'all' ? '#111214' : colors.textSecondary },
                    statRange === 'all' && styles.boldText,
                  ]}
                >
                  All Time
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            Distance, active duration, and energy expenditure
          </Text>
        </View>

        {/* 4 KPI Tiles Grid */}
        <View style={styles.kpiGrid}>
          {/* Distance Volt Card */}
          <View style={[styles.kpiCard, styles.kpiCardFull, { backgroundColor: '#ECFF75' }]}>
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: '#111214' }]}>Distance</Text>
              <Footprints size={16} color="#111214" />
            </View>
            <View style={styles.kpiValueRow}>
              <Text style={[styles.kpiValueLarge, { color: '#111214' }]}>
                {formatDistance(statsSummary.totalKm, settings.unit)}
              </Text>
              <Text style={[styles.kpiUnit, { color: '#111214' }]}> {settings.unit}</Text>
            </View>
          </View>

          {/* Duration */}
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Duration</Text>
              <Timer size={16} color={colors.textSecondary} />
            </View>
            <Text style={[styles.kpiValueMedium, { color: colors.textMain }]}>
              {formatDurationCompact(statsSummary.totalSec)}
            </Text>
          </View>

          {/* Calories */}
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Calories</Text>
              <Flame size={16} color={colors.accentText} />
            </View>
            <View style={styles.kpiValueRow}>
              <Text style={[styles.kpiValueMedium, { color: colors.textMain }]}>
                {statsSummary.totalCal.toLocaleString()}
              </Text>
              <Text style={[styles.kpiUnit, { color: colors.textMuted }]}> kcal</Text>
            </View>
          </View>

          {/* Avg Pace */}
          <View
            style={[
              styles.kpiCard,
              styles.kpiCardFull,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Avg Pace</Text>
              <TrendingUp size={16} color={colors.textSecondary} />
            </View>
            <View style={styles.kpiValueRow}>
              <Text style={[styles.kpiValueMedium, { color: colors.textMain }]}>
                {formatPace(statsSummary.avgPaceSec, settings.unit)}
              </Text>
              <Text style={[styles.kpiUnit, { color: colors.textMuted }]}>/{settings.unit}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 4. Recent Activities */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Recent Activities</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            {activities.length} logged sessions
          </Text>
        </View>

        <View style={styles.activityList}>
          {activities.slice(0, 4).map((activity) => (
            <TouchableOpacity
              key={activity.id}
              activeOpacity={0.7}
              onPress={() => onSelectActivity(activity)}
              style={[styles.activityRow, { borderBottomColor: colors.hairlineBorder }]}
            >
              <View style={styles.activityLeft}>
                <View
                  style={[
                    styles.sportIconBox,
                    {
                      backgroundColor: colors.isDark ? '#141518' : '#18181B',
                      borderColor: colors.hairlineBorder,
                    },
                  ]}
                >
                  <Footprints size={16} color="#E6FE55" />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityTitle, { color: colors.textMain }]} numberOfLines={1}>
                    {activity.title}
                  </Text>
                  <Text style={[styles.activityMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                    {activity.sport} · {activity.dateLabel} · {activity.calories} kcal
                  </Text>
                </View>
              </View>

              <View style={styles.activityRight}>
                <View style={styles.activityStats}>
                  <Text style={[styles.activityDistance, { color: colors.textMain }]}>
                    {formatDistance(activity.distanceKm, settings.unit)} {settings.unit}
                  </Text>
                  <Text style={[styles.activityDuration, { color: colors.textSecondary }]}>
                    {formatDurationCompact(activity.durationSec)}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 5. Analytics Chart */}
      <AnalyticsChartCard
        activities={activities}
        unit={settings.unit}
        colors={colors}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: 8,
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minHeight: Spacing.minTouchTarget,
  },
  avatarFrame: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileTextWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  greetingText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  athleteName: {
    fontSize: 18,
    fontFamily: Typography.fontSansBold,
    marginTop: 1,
  },
  bellBtn: {
    width: Spacing.iconButtonSize,
    height: Spacing.iconButtonSize,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  notifPanel: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: 16,
    maxHeight: 460,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  notifTitle: {
    fontSize: 15,
    fontFamily: Typography.fontSansBold,
  },
  notifActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markReadBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  markReadText: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  closeBtn: {
    padding: 4,
  },
  notifList: {
    marginTop: 8,
  },
  notifItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  notifTextContainer: {
    flex: 1,
  },
  notifItemTitle: {
    fontSize: 13,
    fontFamily: Typography.fontSansSemiBold,
  },
  notifItemBody: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    marginTop: 2,
    lineHeight: 16,
  },
  notifTime: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 4,
  },
  heroCard: {
    borderRadius: Spacing.roundedXl,
    overflow: 'hidden',
    minHeight: 280,
    position: 'relative',
    backgroundColor: '#111214',
  },
  heroImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(17,18,20,0.65)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Spacing.p5,
    minHeight: 280,
    zIndex: 2,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  heroBadge: {
    color: '#D4D4D8',
    fontSize: 11,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  heroBottomRow: {
    zIndex: 2,
    marginTop: 20,
    gap: 16,
  },
  heroTextCol: {
    gap: 6,
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontFamily: Typography.fontDisplay,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 1,
    lineHeight: 38,
    textTransform: 'uppercase',
  },
  heroDesc: {
    color: '#D4D4D8',
    fontSize: 13,
    fontFamily: Typography.fontSans,
    lineHeight: 18,
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  startRunBtn: {
    backgroundColor: '#E6FE55',
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    gap: 8,
    shadowColor: '#E6FE55',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 8,
  },
  startRunText: {
    color: '#111214',
    fontFamily: Typography.fontDisplay,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  exploreBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 16,
    minHeight: Spacing.minTouchTarget,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exploreText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Typography.fontSansSemiBold,
  },
  sectionCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: Spacing.p5,
    gap: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeaderContainer: {
    gap: 4,
  },
  sectionHeaderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
    flexShrink: 1,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: 9999,
    borderWidth: 1,
    padding: 3,
    flexShrink: 0,
  },
  toggleBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  toggleBtnText: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  boldText: {
    fontFamily: Typography.fontSansBold,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    minWidth: '46%',
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 16,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  kpiCardFull: {
    minWidth: '100%',
    borderWidth: 0,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 8,
  },
  kpiValueLarge: {
    fontFamily: Typography.fontDisplay,
    fontSize: 38,
    fontWeight: '800',
    lineHeight: 40,
    fontVariant: ['tabular-nums'],
  },
  kpiValueMedium: {
    fontFamily: Typography.fontDisplay,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  kpiUnit: {
    fontSize: 12,
    fontFamily: Typography.fontSansBold,
    textTransform: 'uppercase',
  },
  activityList: {
    gap: 2,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  sportIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontFamily: Typography.fontSansSemiBold,
  },
  activityMeta: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  activityRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activityStats: {
    alignItems: 'flex-end',
  },
  activityDistance: {
    fontFamily: Typography.fontDisplay,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  activityDuration: {
    fontSize: 11,
    fontFamily: Typography.fontMono,
    marginTop: 2,
  },
});
