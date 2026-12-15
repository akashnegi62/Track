import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, Navigation, Pause, Play, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GpsStatusBadge } from '../components/GpsStatusBadge';
import RouteMapCanvas from '../components/RouteMapCanvas';
import { formatDistance, formatTimerMMSS } from '../data/runnerData';
import { trackingEngine } from '../services/gps/trackingEngine';
import { useTrackingStore } from '../services/gps/trackingStore';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import {
  ActivityRecord,
  AppSettings,
  RunnerRoute,
  SportType,
  WorkoutPlan,
} from '../types';
import SaveActivityScreen from './SaveActivityScreen';

interface LiveRunModalProps {
  sport: SportType;
  title: string;
  route: RunnerRoute;
  workout?: WorkoutPlan;
  settings: AppSettings;
  colors: ThemeColors;
  onClose: () => void;
  onFinishSave: (activity: ActivityRecord) => void;
}

export default function LiveRunModal({
  sport,
  title,
  route,
  workout,
  settings,
  colors,
  onClose,
  onFinishSave,
}: LiveRunModalProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const trackingState = useTrackingStore();
  const [isRunning, setIsRunning] = useState(true);
  const [showSaveScreen, setShowSaveScreen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);

  // Initialize GPS Tracking Engine
  useEffect(() => {
    trackingEngine.startTracking(true);
    return () => {
      trackingEngine.stopTracking();
    };
  }, []);

  // Sync real GPS data when available
  useEffect(() => {
    if (trackingState.distanceMeters > 0) {
      setDistanceKm(Number((trackingState.distanceMeters / 1000).toFixed(2)));
    }
    if (trackingState.movingDurationSeconds > 0) {
      setElapsedSec(trackingState.movingDurationSeconds);
    }
  }, [trackingState.distanceMeters, trackingState.movingDurationSeconds]);

  // Speed factor fallback based on sport
  const kmPerSec = sport === 'Ride' ? 0.0068 : sport === 'Walk' ? 0.0017 : 0.0033;

  useEffect(() => {
    if (!isRunning || showSaveScreen) return;
    const id = setInterval(() => {
      if (trackingState.distanceMeters === 0) {
        setElapsedSec((prev) => prev + 1);
        setDistanceKm((prev) => Number((prev + kmPerSec).toFixed(3)));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, showSaveScreen, kmPerSec, trackingState.distanceMeters]);

  const rawSpeedKmh = elapsedSec > 0 ? distanceKm / (elapsedSec / 3600) : 0;
  const displaySpeed =
    settings.unit === 'mi' ? rawSpeedKmh * 0.621371 : rawSpeedKmh;
  const speedUnitLabel = settings.unit === 'mi' ? 'mph' : 'km/h';

  // Live polyline connecting all recorded coordinates and terminating at the live location marker
  const liveRouteCoordinates = useMemo<[number, number][]>(() => {
    const pts = trackingState.breadcrumbs.map(
      (b) => [b.longitude, b.latitude] as [number, number]
    );
    if (
      pts.length > 0 &&
      isRunning &&
      trackingState.latestCoordinates &&
      (trackingState.gpsAccuracy === null || trackingState.gpsAccuracy <= 15)
    ) {
      const last = pts[pts.length - 1]!;
      const curLng = trackingState.latestCoordinates.longitude;
      const curLat = trackingState.latestCoordinates.latitude;
      if (last[0] !== curLng || last[1] !== curLat) {
        pts.push([curLng, curLat]);
      }
    }
    return pts;
  }, [
    trackingState.breadcrumbs,
    trackingState.latestCoordinates,
    trackingState.gpsAccuracy,
    isRunning,
  ]);

  const handleFinish = () => {
    setIsRunning(false);
    trackingEngine.pauseTracking();
    setShowSaveScreen(true);
  };

  if (showSaveScreen) {
    const trackedCoordinates =
      trackingState.breadcrumbs.length > 0
        ? trackingState.breadcrumbs.map((b) => [b.longitude, b.latitude] as [number, number])
        : trackingState.latestCoordinates
          ? [
              [
                trackingState.latestCoordinates.longitude,
                trackingState.latestCoordinates.latitude,
              ] as [number, number],
            ]
          : undefined;

    return (
      <SaveActivityScreen
        initialTitle={title}
        initialSport={sport}
        route={route}
        workout={workout}
        elapsedSec={elapsedSec}
        distanceKm={distanceKm}
        coordinates={trackedCoordinates}
        currentLocation={trackingState.latestCoordinates}
        settings={settings}
        colors={colors}
        onBackToTimer={() => {
          setShowSaveScreen(false);
          setIsRunning(true);
          trackingEngine.resumeTracking();
        }}
        onDiscard={onClose}
        onSave={onFinishSave}
      />
    );
  }

  return (
    <Modal visible transparent={false} animationType="slide" statusBarTranslucent>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {/* Fullscreen Real Map — centered on current GPS location with live tracked polyline */}
        <View style={StyleSheet.absoluteFill}>
          <RouteMapCanvas
            points={[]}
            coordinates={liveRouteCoordinates}
            currentLocation={trackingState.latestCoordinates ?? undefined}
            cameraMode="follow"
            autoFitBounds={false}
            showFinishMarker={false}
            highContrast={settings.highContrastMap}
            isDark={settings.theme === 'dark'}
            interactiveControls={true}
          />
        </View>

        {/* Top Status Badge & Close Button */}
        <View style={[styles.topBar, { paddingTop: topInset > 0 ? topInset + 10 : 20 }]}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: colors.isDark ? 'rgba(24,25,29,0.92)' : 'rgba(255,255,255,0.92)',
                borderColor: colors.dockBorder,
              },
            ]}
          >
            <View style={[styles.liveDot, { backgroundColor: isRunning ? '#22C55E' : '#EAB308' }]} />
            <Text style={[styles.statusSport, { color: colors.textMain }]}>{sport}</Text>
            <Text style={{ color: colors.textMuted }}>·</Text>
            <Text style={[styles.statusTitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {title}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <GpsStatusBadge
              status={trackingState.gpsSignalLevel}
              accuracyMeters={trackingState.gpsAccuracy}
            />

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: colors.isDark ? 'rgba(24,25,29,0.92)' : 'rgba(255,255,255,0.92)',
                  borderColor: colors.dockBorder,
                },
              ]}
              accessibilityLabel="Close tracker"
            >
              <X size={20} color={colors.textMain} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Floating Stats & Controls Overlay */}
        <View style={[styles.bottomOverlay, { paddingBottom: bottomInset + 12 }]}>
          <View
            style={[
              styles.statsCard,
              {
                backgroundColor: colors.isDark ? 'rgba(20,21,24,0.94)' : 'rgba(255,255,255,0.95)',
                borderColor: colors.glassBorder,
              },
            ]}
          >
            {/* 3 Metric Columns */}
            <View style={styles.metricsRow}>
              <View style={styles.metricCol}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>TIME</Text>
                <Text style={[styles.metricVal, { color: colors.textMain }]}>
                  {formatTimerMMSS(elapsedSec)}
                </Text>
              </View>

              <View style={[styles.metricCol, styles.metricBorderCol, { borderColor: colors.hairlineBorder }]}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  AVG SPEED ({speedUnitLabel})
                </Text>
                <Text style={[styles.metricVal, { color: colors.textMain }]}>
                  {displaySpeed.toFixed(1)}
                </Text>
              </View>

              <View style={styles.metricCol}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  DISTANCE ({settings.unit})
                </Text>
                <Text style={[styles.metricVal, { color: colors.accentText }]}>
                  {formatDistance(distanceKm, settings.unit, 2)}
                </Text>
              </View>
            </View>

            {/* Action Buttons: Pause/Resume + Finish */}
            <View style={styles.btnRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setIsRunning((prev) => {
                    const next = !prev;
                    if (next) trackingEngine.resumeTracking();
                    else trackingEngine.pauseTracking();
                    return next;
                  });
                }}
                style={[
                  styles.pauseResumeBtn,
                  {
                    backgroundColor: colors.isDark ? '#1C1E22' : '#F4F4F5',
                    borderColor: colors.hairlineBorder,
                  },
                ]}
              >
                {isRunning ? (
                  <>
                    <Pause size={18} color={colors.textMain} />
                    <Text style={[styles.btnText, { color: colors.textMain }]}>Pause</Text>
                  </>
                ) : (
                  <>
                    <Play size={18} color="#22C55E" />
                    <Text style={[styles.btnText, { color: '#22C55E' }]}>Resume</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleFinish}
                style={[styles.finishBtn, { backgroundColor: colors.volt }]}
              >
                <CheckCircle2 size={18} color="#111214" strokeWidth={2.4} />
                <Text style={styles.finishBtnText}>Finish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
    maxWidth: '80%',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusSport: {
    fontSize: 12,
    fontFamily: Typography.fontSansBold,
  },
  statusTitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    flexShrink: 1,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomOverlay: {
    padding: 16,
    zIndex: 10,
  },
  statsCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: 20,
    gap: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  metricBorderCol: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: Typography.fontSansSemiBold,
    letterSpacing: 0.8,
  },
  metricVal: {
    fontFamily: Typography.fontDisplay,
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pauseResumeBtn: {
    flex: 1,
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: 14,
    fontFamily: Typography.fontSansBold,
  },
  finishBtn: {
    flex: 1,
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#E6FE55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  finishBtnText: {
    color: '#111214',
    fontSize: 14,
    fontFamily: Typography.fontSansBold,
    textTransform: 'uppercase',
  },
});
