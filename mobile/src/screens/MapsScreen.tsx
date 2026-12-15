import * as Location from 'expo-location';
import {
  ChevronRight,
  ChevronsRight,
  Footprints,
  RotateCcw,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import RouteMapCanvas from '../components/RouteMapCanvas';
import { formatDistance, formatDurationCompact } from '../data/runnerData';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { ActivityRecord, AppSettings, RunnerRoute } from '../types';

interface MapsScreenProps {
  routes: RunnerRoute[];
  activities: ActivityRecord[];
  settings: AppSettings;
  colors: ThemeColors;
  onToggleSaveRoute: (routeId: string) => void;
  onStartRouteRun: (route: RunnerRoute) => void;
  onSelectActivity: (activity: ActivityRecord) => void;
  onReplayRoute?: (route: RunnerRoute) => void;
}

export default function MapsScreen({
  routes,
  activities,
  settings,
  colors,
  onStartRouteRun,
  onSelectActivity,
}: MapsScreenProps) {
  // Initially null -> map shows ONLY current location with 0 route lines
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
    heading?: number | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCurrentLocation() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || !active) return;

        const last = await Location.getLastKnownPositionAsync();
        if (last && active) {
          setUserLocation({
            latitude: last.coords.latitude,
            longitude: last.coords.longitude,
            heading: last.coords.heading,
          });
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (pos && active) {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            heading: pos.coords.heading,
          });
        }
      } catch {
        // Fallback to default center if location is unavailable
      }
    }
    loadCurrentLocation();
    return () => {
      active = false;
    };
  }, []);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) ?? null,
    [activities, selectedActivityId]
  );

  // Compute route points or coordinates for selected activity
  const activePoints = useMemo(() => {
    if (!selectedActivity) return [];
    if (selectedActivity.routeId) {
      const matched = routes.find((r) => r.id === selectedActivity.routeId);
      if (matched?.points && matched.points.length > 0) return matched.points;
    }
    return [];
  }, [selectedActivity, routes]);

  const activeCoordinates = useMemo(() => {
    if (!selectedActivity) return undefined;
    if (selectedActivity.coordinates && selectedActivity.coordinates.length > 0) {
      return selectedActivity.coordinates;
    }
    return undefined;
  }, [selectedActivity]);

  const handleStartRun = () => {
    onStartRouteRun({
      id: `route-live-${Date.now()}`,
      name: 'Live GPS Run',
      location: 'Current Location',
      surface: 'Road',
      distanceKm: 0,
      estMinutes: 0,
      elevationGainM: 0,
      avgPaceSecPerKm: 0,
      calories: 0,
      avgBpm: 140,
      lastRunLabel: 'Live Run',
      saved: false,
      description: 'Tracked live from your current GPS location.',
      points: [],
    });
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.screenBottomWithDock }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header Section */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Route Maps</Text>
        <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
          Explore real-time street maps, 3D topography, and live GPS running routes
        </Text>
      </View>

      {/* 2. Full Map Stage Box */}
      <View
        style={[
          styles.mapStageCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        {/* Full-bleed Real Map Canvas */}
        <View style={styles.mapCanvasWrapper}>
          <RouteMapCanvas
            points={activeCoordinates ? [] : activePoints}
            coordinates={activeCoordinates}
            currentLocation={selectedActivity ? null : userLocation ?? undefined}
            cameraMode={selectedActivity ? 'free' : 'follow'}
            progress={1}
            highContrast={settings.highContrastMap}
            isDark={settings.theme === 'dark'}
            interactiveControls={true}
            controlsPosition="left"
            controlsTop={16}
            height={380}
          />

          {/* Active Activity Route Overlay Banner (if an activity route is selected) */}
          {selectedActivity ? (
            <View
              style={[
                styles.activeActivityBadge,
                {
                  backgroundColor: colors.isDark ? 'rgba(20,21,24,0.92)' : 'rgba(255,255,255,0.95)',
                  borderColor: colors.volt,
                },
              ]}
            >
              <View style={styles.badgeLeft}>
                <View style={styles.liveVoltDot} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.badgeTitle, { color: colors.textMain }]} numberOfLines={1}>
                    {selectedActivity.title}
                  </Text>
                  <Text style={[styles.badgeSub, { color: colors.textSecondary }]}>
                    {formatDistance(selectedActivity.distanceKm, settings.unit)} {settings.unit} · {selectedActivity.dateLabel}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSelectedActivityId(null)}
                style={styles.badgeResetBtn}
                accessibilityLabel="Reset map to current location"
              >
                <RotateCcw size={13} color={colors.accentText} />
                <Text style={[styles.badgeResetText, { color: colors.accentText }]}>Live</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={[
                styles.liveLocationBadge,
                {
                  backgroundColor: colors.isDark ? 'rgba(20,21,24,0.85)' : 'rgba(255,255,255,0.9)',
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <View style={styles.liveGreenDot} />
              <Text style={[styles.liveLocationText, { color: colors.textSecondary }]}>
                Current Location
              </Text>
            </View>
          )}
        </View>

        {/* Action Row: START RUN */}
        <View style={[styles.actionsRow, { backgroundColor: colors.isDark ? '#141518' : '#FFFFFF' }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleStartRun}
            style={styles.startRouteBtn}
            accessibilityRole="button"
            accessibilityLabel="Start Route Run"
          >
            <Text style={styles.startRouteBtnText}>START RUN</Text>
            <ChevronsRight size={18} color="#111214" strokeWidth={2.6} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. Recent Activities (Shows saved workouts below the map) */}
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
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Recent Activities</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              {activities.length} logged {activities.length === 1 ? 'session' : 'sessions'}
            </Text>
          </View>
          <Text style={[styles.hintText, { color: colors.textMuted }]}>
            Tap session to show on map
          </Text>
        </View>

        {activities.length === 0 ? (
          <View style={styles.emptyActivitiesBox}>
            <Footprints size={28} color={colors.textMuted} />
            <Text style={[styles.emptyActivitiesText, { color: colors.textSecondary }]}>
              No logged runs yet. Tap START RUN above to record your first workout!
            </Text>
          </View>
        ) : (
          <View style={styles.activityList}>
            {activities.map((activity) => {
              const isSelected = activity.id === selectedActivityId;
              return (
                <TouchableOpacity
                  key={activity.id}
                  activeOpacity={0.7}
                  onPress={() =>
                    setSelectedActivityId((curr) => (curr === activity.id ? null : activity.id))
                  }
                  style={[
                    styles.activityRow,
                    {
                      backgroundColor: isSelected
                        ? colors.isDark ? 'rgba(236,255,117,0.08)' : 'rgba(236,255,117,0.18)'
                        : 'transparent',
                      borderColor: isSelected ? colors.volt : colors.hairlineBorder,
                      borderWidth: isSelected ? 1.5 : 1,
                      borderRadius: isSelected ? Spacing.roundedMd : 0,
                      paddingHorizontal: isSelected ? 12 : 6,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${activity.title} on map`}
                >
                  <View style={styles.activityLeft}>
                    <View
                      style={[
                        styles.sportIconBox,
                        {
                          backgroundColor: isSelected
                            ? '#ECFF75'
                            : colors.isDark ? '#141518' : '#18181B',
                          borderColor: isSelected ? '#ECFF75' : colors.hairlineBorder,
                        },
                      ]}
                    >
                      <Footprints size={16} color={isSelected ? '#111214' : '#ECFF75'} />
                    </View>
                    <View style={styles.activityInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.activityTitle, { color: colors.textMain }]} numberOfLines={1}>
                          {activity.title}
                        </Text>
                        {isSelected && (
                          <View style={styles.activePill}>
                            <Text style={styles.activePillText}>MAP</Text>
                          </View>
                        )}
                      </View>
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

                    {/* Inspect Details Button */}
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        onSelectActivity(activity);
                      }}
                      style={styles.detailBtn}
                      accessibilityLabel="Open workout details"
                    >
                      <ChevronRight size={18} color={isSelected ? colors.volt : colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: 8,
    gap: 20,
  },
  sectionCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: Spacing.p5,
    gap: 16,
  },
  screenTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  screenSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    lineHeight: 16,
  },
  mapStageCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapCanvasWrapper: {
    height: 380,
    width: '100%',
    position: 'relative',
  },
  activeActivityBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    left: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 8,
    zIndex: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  badgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  liveVoltDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ECFF75',
  },
  badgeTitle: {
    fontSize: 12,
    fontFamily: Typography.fontSansBold,
  },
  badgeSub: {
    fontSize: 10,
    fontFamily: Typography.fontSans,
    marginTop: 1,
  },
  badgeResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(236,255,117,0.18)',
  },
  badgeResetText: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
  },
  liveLocationBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
    zIndex: 25,
  },
  liveGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  liveLocationText: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 0.4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  startRouteBtn: {
    flex: 1,
    backgroundColor: '#ECFF75',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    minHeight: 46,
    borderRadius: 9999,
    shadowColor: '#ECFF75',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  startRouteBtnText: {
    color: '#111214',
    fontFamily: Typography.fontSansBold,
    fontSize: 14,
    letterSpacing: 0.5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  hintText: {
    fontSize: 10,
    fontFamily: Typography.fontSans,
  },
  activityList: {
    gap: 8,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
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
  activePill: {
    backgroundColor: '#ECFF75',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  activePillText: {
    color: '#111214',
    fontSize: 9,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 0.4,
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
  detailBtn: {
    padding: 4,
  },
  emptyActivitiesBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyActivitiesText: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 18,
  },
});
