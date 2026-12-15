import {
  ChevronsRight,
  FileText,
  Flame,
  Footprints,
  HeartPulse,
  Mountain,
  Play,
  Share2,
  Timer,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ElevationProfileChart } from '../components/ElevationProfileChart';
import RouteMapCanvas from '../components/RouteMapCanvas';
import {
  formatDistance,
  formatPace,
  formatTimerMMSS,
} from '../data/runnerData';
import { shareActivityAsGpx } from '../services/gpx/gpxEngine';
import { prepareReplayDataset } from '../services/replay/replayEngine';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { ActivityRecord, AppSettings, RunnerRoute } from '../types';
import Replay3DModal from './Replay3DModal';

interface ActivityDetailModalProps {
  activity: ActivityRecord;
  route: RunnerRoute;
  settings: AppSettings;
  colors: ThemeColors;
  onClose: () => void;
  onRepeatRun: () => void;
}

export default function ActivityDetailModal({
  activity,
  route,
  settings,
  colors,
  onClose,
  onRepeatRun,
}: ActivityDetailModalProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const [showReplay, setShowReplay] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const duration = activity.durationSec || 0;
  const distance = activity.distanceKm || 0;
  const paceSec = distance > 0 ? duration / distance : 0;
  const calories =
    activity.calories ||
    Math.max(1, Math.round(distance * 64 + duration * 0.03));

  const replayDataset = useMemo(() => {
    return prepareReplayDataset(
      route.points,
      activity.distanceKm,
      activity.elevationGainM,
      activity.durationSec,
      activity.coordinates
    );
  }, [route, activity]);

  const handleExportGpx = async () => {
    try {
      setIsExporting(true);
      await shareActivityAsGpx(activity, route);
    } catch (err) {
      console.warn('GPX export error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal visible transparent={false} animationType="slide" statusBarTranslucent>
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: bottomInset + 30 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Full-Width Map Banner with Gradient Overlays */}
          <View
            style={[
              styles.mapBanner,
              { height: 260 + (topInset > 0 ? topInset : 0) },
            ]}
          >
            <RouteMapCanvas
              points={activity.coordinates?.length ? [] : route.points}
              coordinates={activity.coordinates}
              currentLocation={null}
              highContrast={settings.highContrastMap}
              isDark={settings.theme === 'dark'}
              interactiveControls={false}
              height={260 + (topInset > 0 ? topInset : 0)}
            />

            {/* Gradient Scrim */}
            <View
              style={[
                styles.gradientOverlay,
                {
                  backgroundColor: colors.isDark
                    ? 'rgba(17,18,20,0.5)'
                    : 'rgba(244,245,247,0.4)',
                },
              ]}
            />

            {/* Close Button */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={[
                styles.closeBtn,
                {
                  top: topInset > 0 ? topInset + 10 : 20,
                  backgroundColor: colors.isDark
                    ? 'rgba(24,25,29,0.92)'
                    : 'rgba(255,255,255,0.92)',
                  borderColor: colors.dockBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Close activity details"
            >
              <X size={20} color={colors.textMain} />
            </TouchableOpacity>

            {/* Banner Title Overlay */}
            <View style={styles.bannerInfoOverlay}>
              <Text style={[styles.bannerSport, { color: colors.accentText }]}>
                {activity.sport} · {activity.dateLabel}
              </Text>
              <Text
                style={[styles.bannerTitle, { color: colors.textMain }]}
                numberOfLines={2}
              >
                {activity.title}
              </Text>
            </View>
          </View>

          {/* 4 Summary Metric Tiles (2x2 Grid) */}
          <View style={styles.metricTilesGrid}>
            {/* Row 1: DISTANCE (left) & DURATION (right) */}
            <View style={styles.metricTilesRow}>
              {/* 1. Distance Volt Card */}
              <View style={[styles.metricTile, { backgroundColor: '#ECFF75' }]}>
                <View style={styles.metricTileHeader}>
                  <Text style={[styles.tileLabel, { color: '#111214' }]}>Distance</Text>
                  <Footprints size={15} color="#111214" />
                </View>
                <Text style={[styles.tileVal, { color: '#111214' }]}>
                  {formatDistance(distance, settings.unit)}{' '}
                  <Text style={styles.tileUnit}>{settings.unit}</Text>
                </Text>
              </View>

              {/* 2. Duration Card */}
              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.cardSurface,
                    borderColor: colors.hairlineBorder,
                    borderWidth: 1,
                  },
                ]}
              >
                <View style={styles.metricTileHeader}>
                  <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>Duration</Text>
                  <Timer size={15} color={colors.textSecondary} />
                </View>
                <Text style={[styles.tileVal, { color: colors.textMain }]}>
                  {formatTimerMMSS(duration)}
                </Text>
              </View>
            </View>

            {/* Row 2: AVG PACE (left) & CALORIES (right) */}
            <View style={styles.metricTilesRow}>
              {/* 3. Avg Pace Card */}
              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.cardSurface,
                    borderColor: colors.hairlineBorder,
                    borderWidth: 1,
                  },
                ]}
              >
                <View style={styles.metricTileHeader}>
                  <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>Avg Pace</Text>
                  <HeartPulse size={15} color={colors.accentText} />
                </View>
                <Text style={[styles.tileVal, { color: colors.textMain }]}>
                  {formatPace(paceSec, settings.unit)}{' '}
                  <Text style={[styles.tileUnit, { color: colors.textMuted }]}>
                    /{settings.unit}
                  </Text>
                </Text>
              </View>

              {/* 4. Calories Card */}
              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.cardSurface,
                    borderColor: colors.hairlineBorder,
                    borderWidth: 1,
                  },
                ]}
              >
                <View style={styles.metricTileHeader}>
                  <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>Calories</Text>
                  <Flame size={15} color={colors.accentText} />
                </View>
                <Text style={[styles.tileVal, { color: colors.textMain }]}>
                  {calories.toLocaleString()}{' '}
                  <Text style={[styles.tileUnit, { color: colors.textMuted }]}>
                    kcal
                  </Text>
                </Text>
              </View>
            </View>
          </View>

          {/* Quick Actions Strip: 3D Replay & Export GPX */}
          <View style={styles.actionStrip}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowReplay(true)}
              style={[
                styles.actionStripBtn,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <Play size={15} color="#E6FE55" fill="#E6FE55" />
              <Text style={[styles.actionStripBtnText, { color: colors.textMain }]}>
                Replay
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleExportGpx}
              disabled={isExporting}
              style={[
                styles.actionStripBtn,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <Share2 size={15} color={colors.accentText} />
              <Text style={[styles.actionStripBtnText, { color: colors.textMain }]}>
                {isExporting ? 'Exporting...' : 'Export GPX'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Elevation Profile Chart Card */}
          <View
            style={[
              styles.elevationCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <View style={styles.elevationHeader}>
              <View style={styles.elevationTitleRow}>
                <Mountain size={14} color={colors.accentText} />
                <Text style={[styles.elevationTitle, { color: colors.textMain }]}>
                  Elevation Profile
                </Text>
              </View>
              <Text style={[styles.elevationGainText, { color: colors.textSecondary }]}>
                +{activity.elevationGainM || 28}m Gain
              </Text>
            </View>

            <ElevationProfileChart
              dataset={replayDataset}
              progress={1}
              onSeek={() => {}}
              height={90}
            />
          </View>



          {/* Session Notes */}
          {Boolean(activity.notes) && (
            <View
              style={[
                styles.notesCard,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <View style={styles.notesHeaderRow}>
                <FileText size={14} color={colors.textSecondary} />
                <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>
                  SESSION NOTES
                </Text>
              </View>
              <Text style={[styles.notesText, { color: colors.textMain }]}>
                {activity.notes}
              </Text>
            </View>
          )}

          {/* Splits Breakdown */}
          {activity.splits && activity.splits.length > 0 && (
            <View
              style={[
                styles.splitsCard,
                {
                  backgroundColor: colors.glassBg,
                  borderColor: colors.glassBorder,
                },
              ]}
            >
              <Text style={[styles.splitsTitle, { color: colors.textMain }]}>
                {settings.unit === 'mi' ? 'Mile Splits' : 'Kilometer Splits'}
              </Text>
              <View style={styles.splitsGrid}>
                {activity.splits.map((split, i) => (
                  <View
                    key={i}
                    style={[
                      styles.splitRow,
                      {
                        backgroundColor: colors.cardSurface,
                        borderColor: colors.hairlineBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.splitKm, { color: colors.textSecondary }]}>
                      {settings.unit === 'mi' ? 'Mi' : 'Km'} {i + 1}
                    </Text>
                    <Text style={[styles.splitVal, { color: colors.textMain }]}>
                      {split}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Run This Again CTA */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onRepeatRun}
            style={[styles.repeatBtn, { backgroundColor: colors.volt }]}
            accessibilityRole="button"
            accessibilityLabel="Run this activity again"
          >
            <Text style={styles.repeatBtnText}>Run This Again</Text>
            <ChevronsRight size={22} color="#111214" strokeWidth={2.8} />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* 3D Terrain Replay Modal */}
      {showReplay && (
        <Replay3DModal
          route={route}
          activityTitle={activity.title}
          durationSec={activity.durationSec}
          distanceKm={activity.distanceKm}
          elevationGainM={activity.elevationGainM}
          coordinates={activity.coordinates}
          settings={settings}
          colors={colors}
          onClose={() => setShowReplay(false)}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
    gap: 14,
  },
  mapBanner: {
    height: 260,
    width: '100%',
    position: 'relative',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  closeBtn: {
    position: 'absolute',
    top: 52,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  bannerInfoOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    gap: 4,
  },
  bannerSport: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  bannerTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  metricTilesGrid: {
    gap: 10,
    paddingHorizontal: 16,
  },
  metricTilesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricTile: {
    flex: 1,
    borderRadius: Spacing.roundedLg,
    padding: 14,
    minHeight: 84,
    justifyContent: 'space-between',
  },
  metricTileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSansSemiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tileVal: {
    fontFamily: Typography.fontDisplay,
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  tileUnit: {
    fontSize: 11,
    fontFamily: Typography.fontSansBold,
    textTransform: 'uppercase',
  },
  actionStrip: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
  },
  actionStripBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
  },
  actionStripBtnText: {
    fontSize: 13,
    fontFamily: Typography.fontSansBold,
  },
  elevationCard: {
    marginHorizontal: 16,
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  elevationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  elevationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  elevationTitle: {
    fontSize: 12,
    fontFamily: Typography.fontSansBold,
  },
  elevationGainText: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  notesCard: {
    marginHorizontal: 16,
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  notesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notesLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSansSemiBold,
    letterSpacing: 0.5,
  },
  notesText: {
    fontSize: 13,
    fontFamily: Typography.fontSans,
    lineHeight: 18,
  },
  splitsCard: {
    marginHorizontal: 16,
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  splitsTitle: {
    fontSize: 14,
    fontFamily: Typography.fontSansBold,
  },
  splitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  splitRow: {
    flex: 1,
    minWidth: '47%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  splitKm: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  splitVal: {
    fontSize: 13,
    fontFamily: Typography.fontMonoBold,
  },
  repeatBtn: {
    marginHorizontal: 16,
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    shadowColor: '#E6FE55',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  repeatBtnText: {
    color: '#111214',
    fontFamily: Typography.fontDisplay,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
