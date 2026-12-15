import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { formatDistance, formatDurationCompact } from '../data/runnerData';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { ActivityRecord, AppSettings } from '../types';

export interface AnalyticsChartCardProps {
  activities: ActivityRecord[];
  unit: AppSettings['unit'];
  colors: ThemeColors;
}

type AnalyticsRange = 'weekly' | 'monthly';

interface ChartBucket {
  key: string;
  label: string;
  subLabel: string;
  distanceKm: number;
  durationSec: number;
  calories: number;
  sessions: number;
  isCurrent: boolean;
}

const WEEK_DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const NEON_ACCENT = '#E2F163';

function getStartOfWeekMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function AnalyticsChartCard({
  activities,
  unit,
  colors,
}: AnalyticsChartCardProps) {
  const [range, setRange] = useState<AnalyticsRange>('weekly');

  const buckets: ChartBucket[] = useMemo(() => {
    const now = new Date();

    if (range === 'weekly') {
      const monday = getStartOfWeekMonday(now);
      const todayIndex = now.getDay() === 0 ? 6 : now.getDay() - 1;

      const weekBuckets: ChartBucket[] = WEEK_DAY_LABELS.map((label, idx) => {
        const dayDate = new Date(monday);
        dayDate.setDate(monday.getDate() + idx);
        const subLabel = dayDate.toLocaleDateString([], {
          month: 'short',
          day: 'numeric',
        });
        return {
          key: `w-${idx}`,
          label,
          subLabel,
          distanceKm: 0,
          durationSec: 0,
          calories: 0,
          sessions: 0,
          isCurrent: idx === todayIndex,
        };
      });

      const weekStartMs = monday.getTime();
      const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;

      for (const act of activities) {
        const dt = new Date(act.dateISO);
        const ms = dt.getTime();
        if (Number.isNaN(ms)) continue;
        if (ms >= weekStartMs && ms < weekEndMs) {
          const dayIdx = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
          const b = weekBuckets[dayIdx];
          if (b) {
            b.distanceKm += act.distanceKm;
            b.durationSec += act.durationSec;
            b.calories += act.calories;
            b.sessions += 1;
          }
        }
      }

      return weekBuckets;
    }

    // Monthly view: divide current month into weekly intervals (Wk 1 .. Wk 4/5)
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthShort = now.toLocaleDateString([], { month: 'short' });
    const currentWeekIdx = Math.min(
      Math.ceil(now.getDate() / 7) - 1,
      Math.ceil(daysInMonth / 7) - 1
    );

    const totalWeeks = Math.ceil(daysInMonth / 7);
    const monthBuckets: ChartBucket[] = Array.from({ length: totalWeeks }, (_, idx) => {
      const startDay = idx * 7 + 1;
      const endDay = Math.min(daysInMonth, (idx + 1) * 7);
      return {
        key: `m-${idx}`,
        label: `Wk ${idx + 1}`,
        subLabel: `${monthShort} ${startDay}–${endDay}`,
        distanceKm: 0,
        durationSec: 0,
        calories: 0,
        sessions: 0,
        isCurrent: idx === currentWeekIdx,
      };
    });

    for (const act of activities) {
      const dt = new Date(act.dateISO);
      if (Number.isNaN(dt.getTime())) continue;
      if (dt.getFullYear() === year && dt.getMonth() === month) {
        const weekIdx = Math.min(totalWeeks - 1, Math.floor((dt.getDate() - 1) / 7));
        const b = monthBuckets[weekIdx];
        if (b) {
          b.distanceKm += act.distanceKm;
          b.durationSec += act.durationSec;
          b.calories += act.calories;
          b.sessions += 1;
        }
      }
    }

    return monthBuckets;
  }, [activities, range]);

  const defaultSelectedIdx = useMemo(() => {
    // Prefer latest bucket with activity; fallback to current day/week
    for (let i = buckets.length - 1; i >= 0; i--) {
      if ((buckets[i]?.distanceKm ?? 0) > 0) return i;
    }
    const currentIdx = buckets.findIndex((b) => b.isCurrent);
    return currentIdx >= 0 ? currentIdx : 0;
  }, [buckets]);

  const [selectedIdx, setSelectedIdx] = useState<number>(defaultSelectedIdx);

  useEffect(() => {
    setSelectedIdx(defaultSelectedIdx);
  }, [defaultSelectedIdx, range]);

  const safeSelectedIdx = Math.min(Math.max(0, selectedIdx), Math.max(0, buckets.length - 1));
  const activeBucket = buckets[safeSelectedIdx];

  const totalDistanceKm = useMemo(
    () => buckets.reduce((sum, b) => sum + b.distanceKm, 0),
    [buckets]
  );
  const totalDurationSec = useMemo(
    () => buckets.reduce((sum, b) => sum + b.durationSec, 0),
    [buckets]
  );

  // Max value in display unit for nice grid scale
  const maxRawKm = useMemo(() => {
    const peak = Math.max(...buckets.map((b) => b.distanceKm), 0);
    if (peak <= 0) return unit === 'mi' ? 5 / 0.621371 : 5;
    if (peak < 1) return 1;
    return Math.ceil(peak * 1.2);
  }, [buckets, unit]);

  const displayMaxLabel = formatDistance(maxRawKm, unit, maxRawKm < 2 ? 1 : 0);
  const displayMidLabel = formatDistance(maxRawKm / 2, unit, maxRawKm < 2 ? 1 : 1);

  const cardBg = colors.isDark ? '#1C1C1E' : colors.glassBg;
  const cardBorder = colors.isDark ? 'rgba(255, 255, 255, 0.08)' : colors.glassBorder;
  const gridLineColor = colors.isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(17, 18, 20, 0.08)';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
        },
      ]}
    >
      {/* Header Row: Title + Weekly / Monthly Toggle */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.textMain }]}>Analytics</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {formatDistance(totalDistanceKm, unit)} {unit} · {formatDurationCompact(totalDurationSec)}
          </Text>
        </View>

        <View
          style={[
            styles.toggleTrack,
            {
              backgroundColor: colors.isDark ? '#141518' : '#E4E4E7',
              borderColor: colors.isDark ? 'rgba(255, 255, 255, 0.08)' : colors.hairlineBorder,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setRange('weekly')}
            style={[
              styles.toggleBtn,
              range === 'weekly' && { backgroundColor: NEON_ACCENT },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Weekly analytics view"
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color: range === 'weekly' ? '#111214' : colors.textSecondary,
                  fontFamily: range === 'weekly' ? Typography.fontSansBold : Typography.fontSansMedium,
                },
              ]}
            >
              Weekly
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setRange('monthly')}
            style={[
              styles.toggleBtn,
              range === 'monthly' && { backgroundColor: NEON_ACCENT },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Monthly analytics view"
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color: range === 'monthly' ? '#111214' : colors.textSecondary,
                  fontFamily: range === 'monthly' ? Typography.fontSansBold : Typography.fontSansMedium,
                },
              ]}
            >
              Monthly
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Interactive Tooltip Banner for Active Bar */}
      {activeBucket && (
        <View
          style={[
            styles.tooltipBar,
            {
              backgroundColor: colors.isDark ? '#141518' : '#F4F4F5',
              borderColor: colors.isDark ? 'rgba(226, 241, 99, 0.28)' : colors.hairlineBorder,
            },
          ]}
        >
          <View style={styles.tooltipLeft}>
            <View style={styles.tooltipDot} />
            <Text style={[styles.tooltipLabel, { color: colors.textMain }]}>
              {activeBucket.label} ({activeBucket.subLabel})
            </Text>
          </View>
          <View style={styles.tooltipRight}>
            <Text style={[styles.tooltipValue, { color: colors.isDark ? NEON_ACCENT : colors.accentText }]}>
              {formatDistance(activeBucket.distanceKm, unit, activeBucket.distanceKm > 0 && activeBucket.distanceKm < 1 ? 2 : 1)} {unit}
            </Text>
            <Text style={[styles.tooltipMeta, { color: colors.textSecondary }]}>
              · {formatDurationCompact(activeBucket.durationSec)}
              {activeBucket.sessions > 0
                ? ` · ${activeBucket.sessions} ${activeBucket.sessions === 1 ? 'run' : 'runs'}`
                : ''}
            </Text>
          </View>
        </View>
      )}

      {/* Bar Chart Area with Gridlines */}
      <View style={styles.chartStage}>
        {/* Y-Axis Labels + Horizontal Gridlines */}
        <View style={styles.yAxisCol}>
          <Text style={[styles.yAxisLabel, { color: colors.textMuted }]}>{displayMaxLabel}</Text>
          <Text style={[styles.yAxisLabel, { color: colors.textMuted }]}>{displayMidLabel}</Text>
          <Text style={[styles.yAxisLabel, { color: colors.textMuted }]}>0</Text>
        </View>

        <View style={styles.plotArea}>
          {/* Subtle Horizontal Gridlines */}
          <View style={styles.gridOverlay} pointerEvents="none">
            <View style={[styles.gridLine, { borderBottomColor: gridLineColor }]} />
            <View style={[styles.gridLine, { borderBottomColor: gridLineColor }]} />
            <View style={[styles.gridLine, { borderBottomColor: gridLineColor }]} />
          </View>

          {/* Interactive Bars */}
          <View style={styles.barsRow}>
            {buckets.map((bucket, idx) => {
              const isSelected = idx === safeSelectedIdx;
              const ratio = maxRawKm > 0 ? bucket.distanceKm / maxRawKm : 0;
              const barHeightPct =
                bucket.distanceKm > 0 ? Math.max(10, Math.min(100, Math.round(ratio * 100))) : 4;

              const webHoverProps =
                Platform.OS === 'web'
                  ? ({ onMouseEnter: () => setSelectedIdx(idx) } as any)
                  : {};

              return (
                <TouchableOpacity
                  key={bucket.key}
                  activeOpacity={0.75}
                  onPress={() => setSelectedIdx(idx)}
                  style={styles.barCol}
                  accessibilityRole="button"
                  accessibilityLabel={`${bucket.label}: ${formatDistance(bucket.distanceKm, unit)} ${unit}`}
                  {...webHoverProps}
                >
                  {/* Floating Value Tooltip Pill directly over selected bar when > 0 */}
                  <View style={styles.barTopSlot}>
                    {isSelected && (
                      <View style={styles.floatingValuePill}>
                        <Text style={styles.floatingValueText}>
                          {formatDistance(
                            bucket.distanceKm,
                            unit,
                            bucket.distanceKm > 0 && bucket.distanceKm < 1 ? 1 : 1
                          )}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${barHeightPct}%`,
                          backgroundColor:
                            bucket.distanceKm > 0
                              ? isSelected
                                ? NEON_ACCENT
                                : 'rgba(226, 241, 99, 0.45)'
                              : isSelected
                                ? 'rgba(226, 241, 99, 0.35)'
                                : colors.isDark
                                  ? 'rgba(255, 255, 255, 0.08)'
                                  : 'rgba(17, 18, 20, 0.08)',
                        },
                      ]}
                    />
                  </View>

                  <Text
                    style={[
                      styles.xAxisLabel,
                      {
                        color: isSelected
                          ? colors.isDark
                            ? NEON_ACCENT
                            : colors.textMain
                          : colors.textMuted,
                        fontFamily: isSelected ? Typography.fontSansBold : Typography.fontSansMedium,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {bucket.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: Spacing.p5,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  toggleTrack: {
    flexDirection: 'row',
    borderRadius: 9999,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  toggleText: {
    fontSize: 11,
  },
  tooltipBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  tooltipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  tooltipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: NEON_ACCENT,
  },
  tooltipLabel: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  tooltipRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tooltipValue: {
    fontSize: 13,
    fontFamily: Typography.fontMonoBold,
  },
  tooltipMeta: {
    fontSize: 11,
    fontFamily: Typography.fontMono,
  },
  chartStage: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: 176,
    gap: 8,
    marginTop: 2,
  },
  yAxisCol: {
    justifyContent: 'space-between',
    paddingTop: 22,
    paddingBottom: 22,
    alignItems: 'flex-end',
    minWidth: 24,
  },
  yAxisLabel: {
    fontSize: 10,
    fontFamily: Typography.fontMono,
  },
  plotArea: {
    flex: 1,
    position: 'relative',
  },
  gridOverlay: {
    position: 'absolute',
    top: 24,
    bottom: 24,
    left: 0,
    right: 0,
    justifyContent: 'space-between',
  },
  gridLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    width: '100%',
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barTopSlot: {
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingValuePill: {
    backgroundColor: NEON_ACCENT,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  floatingValueText: {
    color: '#111214',
    fontSize: 9,
    fontFamily: Typography.fontMonoBold,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 28,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  xAxisLabel: {
    fontSize: 11,
    height: 16,
  },
});
