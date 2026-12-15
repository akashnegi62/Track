import { StatusBar } from 'expo-status-bar';
import {
  FastForward,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ElevationProfileChart } from '../components/ElevationProfileChart';
import { CameraMode } from '../components/map/bridgeTypes';
import { RealMapViewRef } from '../components/map/RealMapView';
import RouteMapCanvas from '../components/RouteMapCanvas';
import { formatDistance, formatTimerMMSS } from '../data/runnerData';
import {
  interpolateReplayPoint,
  prepareReplayDataset,
  ReplayDataset,
} from '../services/replay/replayEngine';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { AppSettings, RunnerRoute } from '../types';

interface Replay3DModalProps {
  route: RunnerRoute;
  activityTitle?: string;
  durationSec?: number;
  distanceKm?: number;
  elevationGainM?: number;
  coordinates?: [number, number][];
  settings: AppSettings;
  colors: ThemeColors;
  onClose: () => void;
}

const PLAYBACK_SPEEDS = [1, 2, 4] as const;
type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

const TRAVELED_COLOR = '#DDF833';
const REMAINING_COLOR = '#888888';

export default function Replay3DModal({
  route,
  activityTitle,
  durationSec,
  distanceKm,
  elevationGainM,
  coordinates,
  settings,
  colors,
  onClose,
}: Replay3DModalProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const mapRef = useRef<RealMapViewRef>(null);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [cameraMode, setCameraMode] = useState<CameraMode>('free');

  const progressRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const dataset: ReplayDataset = useMemo(() => {
    const resolvedDist = distanceKm ?? route.distanceKm;
    const resolvedElev = elevationGainM ?? route.elevationGainM;
    const resolvedDur = durationSec ?? route.estMinutes * 60;
    return prepareReplayDataset(
      route.points,
      resolvedDist,
      resolvedElev,
      resolvedDur,
      coordinates
    );
  }, [route, distanceKm, elevationGainM, durationSec, coordinates]);

  const replayState = useMemo(() => {
    return interpolateReplayPoint(dataset, progress);
  }, [dataset, progress]);

  // Static initial state so 60fps playback drives the map solely via setReplayFrame
  const initialReplayState = useMemo(() => {
    return interpolateReplayPoint(dataset, 0);
  }, [dataset]);

  const initialMapLocation = useMemo(
    () => ({
      latitude: initialReplayState.latitude,
      longitude: initialReplayState.longitude,
      heading: initialReplayState.heading,
    }),
    [initialReplayState]
  );

  // Keep base animation cycle brisk and smooth regardless of total workout length
  const baseReplayDurationSec = useMemo(() => {
    return Math.min(30, Math.max(12, dataset.totalDurationSeconds || 15));
  }, [dataset.totalDurationSeconds]);

  const pushFrameToMap = useCallback(
    (targetProgress: number, smoothFollow: boolean) => {
      const frame = interpolateReplayPoint(dataset, targetProgress);
      if (dataset.coordinates.length === 0) return;

      mapRef.current?.setReplayFrame({
        location: [frame.longitude, frame.latitude],
        heading: frame.heading,
        traveledCoordinates: frame.traveledCoordinates,
        remainingCoordinates: frame.remainingCoordinates,
        traveledColor: TRAVELED_COLOR,
        traveledWidth: 5,
        remainingColor: REMAINING_COLOR,
        remainingWidth: 4,
        smoothFollow,
      });
    },
    [dataset]
  );

  // Sync initial frame & fit full route bounds once map finishes loading
  const handleMapReady = useCallback(() => {
    pushFrameToMap(progressRef.current, false);
    const coords = dataset.coordinates;
    if (coords.length > 1) {
      let minLng = Infinity,
        maxLng = -Infinity,
        minLat = Infinity,
        maxLat = -Infinity;
      for (const [lng, lat] of coords) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      if (minLng < Infinity && maxLng > -Infinity && (minLng !== maxLng || minLat !== maxLat)) {
        mapRef.current?.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          45
        );
      }
    }
  }, [dataset.coordinates, pushFrameToMap]);

  // Smooth 60fps requestAnimationFrame playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      lastFrameTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dtSec = Math.min(0.1, Math.max(0, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      const deltaProgress = (dtSec / baseReplayDurationSec) * speed;
      const next = Math.min(1, progressRef.current + deltaProgress);
      progressRef.current = next;

      pushFrameToMap(next, true);
      setProgress(next);

      if (next >= 1) {
        setIsPlaying(false);
        rafIdRef.current = null;
        return;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      lastFrameTimeRef.current = null;
    };
  }, [isPlaying, speed, baseReplayDurationSec, pushFrameToMap]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      if (progressRef.current >= 1) {
        progressRef.current = 0;
        setProgress(0);
        pushFrameToMap(0, false);
      }
      setCameraMode('follow');
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    progressRef.current = 0;
    setProgress(0);
    setCameraMode('follow');
    pushFrameToMap(0, false);
  };

  const cycleSpeed = () => {
    const idx = PLAYBACK_SPEEDS.indexOf(speed);
    const nextIdx = (idx + 1) % PLAYBACK_SPEEDS.length;
    setSpeed(PLAYBACK_SPEEDS[nextIdx]!);
  };

  const handleSeek = useCallback(
    (newP: number) => {
      const clamped = Math.max(0, Math.min(1, newP));
      progressRef.current = clamped;
      setProgress(clamped);
      pushFrameToMap(clamped, false);
    },
    [pushFrameToMap]
  );

  const handleClose = () => {
    setIsPlaying(false);
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    onClose();
  };

  const displaySpeed =
    settings.unit === 'mi'
      ? replayState.currentSpeedKmh * 0.621371
      : replayState.currentSpeedKmh;
  const speedUnitLabel = settings.unit === 'mi' ? 'mph' : 'km/h';

  return (
    <Modal visible transparent={false} animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {/* Top Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: topInset > 0 ? topInset + 8 : 16,
              borderBottomColor: colors.dockBorder,
            },
          ]}
        >
          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerSub, { color: colors.accentText }]}>INTERACTIVE 3D REPLAY</Text>
            <Text style={[styles.headerTitle, { color: colors.textMain }]} numberOfLines={1}>
              {activityTitle || route.name}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleClose}
            style={[styles.closeBtn, { backgroundColor: colors.cardSurface, borderColor: colors.dockBorder }]}
            accessibilityLabel="Close replay"
          >
            <X size={18} color={colors.textMain} />
          </TouchableOpacity>
        </View>

        <View style={[styles.body, { paddingBottom: bottomInset + 12 }]}>
          {/* Expanded Map Container filling available vertical space */}
          <View style={styles.mapCard}>
            <RouteMapCanvas
              ref={mapRef}
              coordinates={initialReplayState.traveledCoordinates}
              remainingCoordinates={initialReplayState.remainingCoordinates}
              currentLocation={initialMapLocation}
              progress={1}
              autoFitBounds={false}
              showFinishMarker={false}
              cameraMode={cameraMode}
              onCameraModeChange={setCameraMode}
              onMapReady={handleMapReady}
              routeColor={TRAVELED_COLOR}
              routeWidth={5}
              remainingColor={REMAINING_COLOR}
              remainingWidth={4}
              highContrast={settings.highContrastMap}
              isDark={colors.isDark}
              interactiveControls={true}
              controlsPosition="left"
              controlsBottom={72}
              terrain3dEnabled={true}
            />

            {/* Live Telemetry HUD Overlay anchored to bottom of expanded map */}
            <View style={styles.hudOverlay}>
              <View style={styles.hudItem}>
                <Text style={styles.hudLabel}>DISTANCE</Text>
                <Text style={styles.hudVal}>
                  {formatDistance(replayState.cumulativeDistanceKm, settings.unit, 2)}{' '}
                  <Text style={styles.hudUnit}>{settings.unit}</Text>
                </Text>
              </View>

              <View style={styles.hudItem}>
                <Text style={styles.hudLabel}>SPEED</Text>
                <Text style={styles.hudVal}>
                  {displaySpeed.toFixed(1)}{' '}
                  <Text style={styles.hudUnit}>{speedUnitLabel}</Text>
                </Text>
              </View>

              <View style={styles.hudItem}>
                <Text style={styles.hudLabel}>ALTITUDE</Text>
                <Text style={styles.hudVal}>
                  {replayState.altitude} <Text style={styles.hudUnit}>m</Text>
                </Text>
              </View>

              <View style={styles.hudItem}>
                <Text style={styles.hudLabel}>ELAPSED</Text>
                <Text style={styles.hudVal}>{formatTimerMMSS(replayState.elapsedSeconds)}</Text>
              </View>
            </View>
          </View>

          {/* Bottom-Pinned Elevation Profile & Playback Controls */}
          <View style={styles.bottomSection}>
            {/* Elevation Profile Chart with Scrubber */}
            <View
              style={[
                styles.chartCard,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <View style={styles.chartHeader}>
                <View style={styles.chartTitleRow}>
                  <Mountain size={15} color={colors.accentText} />
                  <Text style={[styles.chartTitle, { color: colors.textMain }]}>Elevation Profile</Text>
                </View>
                <Text style={[styles.chartGain, { color: colors.textSecondary }]}>
                  +{replayState.cumulativeElevationGainM}m Gain
                </Text>
              </View>

              <ElevationProfileChart
                dataset={dataset}
                progress={progress}
                onSeek={handleSeek}
                height={90}
              />
            </View>

            {/* Controls Dock */}
            <View
              style={[
                styles.controlsCard,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              {/* Speed Toggle (1x -> 2x -> 4x) */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={cycleSpeed}
                style={[styles.speedBtn, { borderColor: colors.dockBorder }]}
                accessibilityRole="button"
                accessibilityLabel={`Playback speed ${speed}x`}
              >
                <FastForward size={14} color={colors.accentText} />
                <Text style={[styles.speedText, { color: colors.textMain }]}>{speed}x</Text>
              </TouchableOpacity>

              {/* Play / Pause Primary Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleTogglePlay}
                style={[styles.playBtn, { backgroundColor: TRAVELED_COLOR }]}
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? 'Pause replay' : 'Play replay'}
              >
                {isPlaying ? (
                  <Pause size={22} color="#111214" fill="#111214" />
                ) : (
                  <Play size={22} color="#111214" fill="#111214" />
                )}
              </TouchableOpacity>

              {/* Reset Button */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleReset}
                style={[styles.restartBtn, { borderColor: colors.dockBorder }]}
                accessibilityRole="button"
                accessibilityLabel="Reset replay to start"
              >
                <RotateCcw size={16} color={colors.textSecondary} />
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleCol: {
    flex: 1,
    marginRight: 12,
  },
  headerSub: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: Typography.fontSansBold,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  mapCard: {
    flex: 1,
    minHeight: 240,
    borderRadius: Spacing.roundedLg,
    overflow: 'hidden',
    position: 'relative',
  },
  bottomSection: {
    gap: 12,
  },
  hudOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(17, 18, 20, 0.90)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 25,
  },
  hudItem: {
    alignItems: 'center',
    gap: 2,
  },
  hudLabel: {
    fontSize: 9,
    fontFamily: Typography.fontSansBold,
    color: '#A1A1AA',
    letterSpacing: 0.4,
  },
  hudVal: {
    fontSize: 13,
    fontFamily: Typography.fontMonoBold,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  hudUnit: {
    fontSize: 9,
    fontFamily: Typography.fontSansBold,
    color: '#DDF833',
  },
  chartCard: {
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chartTitle: {
    fontSize: 13,
    fontFamily: Typography.fontSansBold,
  },
  chartGain: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  controlsCard: {
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  speedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  speedText: {
    fontSize: 12,
    fontFamily: Typography.fontMonoBold,
  },
  playBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DDF833',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  restartBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
