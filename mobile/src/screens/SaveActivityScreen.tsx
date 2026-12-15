import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, Flame, Footprints, Gauge, Play, Timer, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RouteMapCanvas from '../components/RouteMapCanvas';
import { formatDistance, formatTimerMMSS } from '../data/runnerData';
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

const SPORT_OPTIONS: SportType[] = [
  'Run',
  'Ride',
  'Walk',
  'Trail Run',
  'HIIT Sprint',
  'Treadmill',
  'Rowing',
  'Hiking',
];

interface SaveActivityScreenProps {
  initialTitle: string;
  initialSport: SportType;
  route: RunnerRoute;
  workout?: WorkoutPlan;
  elapsedSec: number;
  distanceKm: number;
  coordinates?: [number, number][];
  currentLocation?: { latitude: number; longitude: number } | null;
  settings: AppSettings;
  colors: ThemeColors;
  onBackToTimer: () => void;
  onDiscard: () => void;
  onSave: (activity: ActivityRecord) => void;
}

export default function SaveActivityScreen({
  initialTitle,
  initialSport,
  route,
  workout,
  elapsedSec,
  distanceKm,
  coordinates,
  currentLocation,
  settings,
  colors,
  onBackToTimer,
  onDiscard,
  onSave,
}: SaveActivityScreenProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const [activityTitle, setActivityTitle] = useState(initialTitle);
  const [selectedSport, setSelectedSport] = useState<SportType>(initialSport);
  const [notes, setNotes] = useState(
    workout
      ? `Completed ${workout.title} (${workout.level} · ${workout.targetValue}).`
      : route.id.startsWith('route-live-')
        ? 'Tracked live from current GPS location.'
        : `Tracked live along ${route.name}.`
  );

  const finalDist = Math.max(0.1, Number(distanceKm.toFixed(2)));
  const finalDur = Math.max(15, elapsedSec);
  const rawSpeedKmh = elapsedSec > 0 ? distanceKm / (elapsedSec / 3600) : 0;
  const displaySpeed =
    settings.unit === 'mi' ? rawSpeedKmh * 0.621371 : rawSpeedKmh;
  const speedUnitLabel = settings.unit === 'mi' ? 'mph' : 'km/h';
  const estimatedCalories = Math.max(1, Math.round(finalDist * 64 + finalDur * 0.03));

  const handleDiscardPress = () => {
    Alert.alert(
      'Discard Session?',
      'Are you sure you want to discard this recorded workout? It will not be saved.',
      [
        { text: 'Keep Session', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onDiscard },
      ]
    );
  };

  const handleSaveSubmit = () => {
    const now = new Date();
    const cleanTitle = activityTitle.trim() || `${selectedSport} Session`;
    const record: ActivityRecord = {
      id: `act-${Date.now()}`,
      title: cleanTitle,
      sport: selectedSport,
      dateISO: now.toISOString(),
      dateLabel: `Today · ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
      distanceKm: finalDist,
      durationSec: finalDur,
      calories: estimatedCalories,
      avgBpm: selectedSport === 'Ride' ? 136 : selectedSport === 'Walk' ? 106 : 148,
      elevationGainM: Math.round(finalDist * 8),
      routeId: route.id,
      coordinates: coordinates && coordinates.length > 0 ? coordinates : undefined,
      notes: notes.trim() || undefined,
    };
    onSave(record);
  };

  return (
    <Modal visible transparent={false} animationType="slide" statusBarTranslucent>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {/* Sticky Header */}
        <View
          style={[
            styles.headerBar,
            {
              backgroundColor: colors.isDark ? '#111214' : '#F4F5F7',
              borderBottomColor: colors.hairlineBorder,
              paddingTop: topInset > 0 ? topInset + 10 : 16,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onBackToTimer}
            style={[
              styles.resumeBtn,
              {
                backgroundColor: colors.isDark ? 'rgba(230,254,85,0.14)' : 'rgba(74,99,0,0.12)',
                borderColor: colors.isDark ? 'rgba(230,254,85,0.35)' : 'rgba(74,99,0,0.25)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Resume activity"
          >
            <Play size={18} color={colors.accentText} fill={colors.accentText} />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { color: colors.textMain }]}>Save Activity</Text>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleDiscardPress}
            style={[
              styles.discardBtn,
              {
                backgroundColor: colors.isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                borderColor: 'rgba(239,68,68,0.25)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Discard activity"
          >
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 32 }]} showsVerticalScrollIndicator={false}>
          {/* Map Preview Banner */}
          <View
            style={[
              styles.mapBannerCard,
              {
                backgroundColor: colors.glassBg,
                borderColor: colors.glassBorder,
              },
            ]}
          >
            <RouteMapCanvas
              points={[]}
              coordinates={coordinates}
              currentLocation={coordinates && coordinates.length > 0 ? null : currentLocation}
              progress={1}
              highContrast={settings.highContrastMap}
              isDark={settings.theme === 'dark'}
              interactiveControls={false}
              height={180}
            />
          </View>

          {/* 4 Summary Metric Tiles */}
          <View style={styles.metricTilesGrid}>
            {/* Distance */}
            <View style={[styles.metricTile, { backgroundColor: '#ECFF75' }]}>
              <View style={styles.metricTileHeader}>
                <Text style={[styles.tileLabel, { color: '#111214' }]}>Distance</Text>
                <Footprints size={14} color="#111214" />
              </View>
              <Text style={[styles.tileVal, { color: '#111214' }]}>
                {formatDistance(finalDist, settings.unit)}{' '}
                <Text style={styles.tileUnit}>{settings.unit}</Text>
              </Text>
            </View>

            {/* Time */}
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
                <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>Time</Text>
                <Timer size={14} color={colors.textSecondary} />
              </View>
              <Text style={[styles.tileVal, { color: colors.textMain }]}>
                {formatTimerMMSS(finalDur)}
              </Text>
            </View>

            {/* Avg Speed */}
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
                <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>Avg Speed</Text>
                <Gauge size={14} color={colors.textSecondary} />
              </View>
              <Text style={[styles.tileVal, { color: colors.textMain }]}>
                {displaySpeed.toFixed(1)}{' '}
                <Text style={styles.tileUnit}>{speedUnitLabel}</Text>
              </Text>
            </View>

            {/* Calories */}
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
                <Flame size={14} color={colors.accentText} />
              </View>
              <Text style={[styles.tileVal, { color: colors.textMain }]}>
                {estimatedCalories}{' '}
                <Text style={styles.tileUnit}>kcal</Text>
              </Text>
            </View>
          </View>

          {/* Form Section */}
          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.glassBg,
                borderColor: colors.glassBorder,
              },
            ]}
          >
            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Activity Title
              </Text>
              <TextInput
                value={activityTitle}
                onChangeText={setActivityTitle}
                placeholder="Name your workout"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textMain,
                  },
                ]}
              />
            </View>

            {/* Sport Type Chips */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Sport Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {SPORT_OPTIONS.map((sp) => {
                  const active = selectedSport === sp;
                  return (
                    <TouchableOpacity
                      key={sp}
                      onPress={() => setSelectedSport(sp)}
                      style={[
                        styles.chipBtn,
                        {
                          backgroundColor: active ? colors.volt : colors.chipInactiveBg,
                          borderColor: active ? colors.volt : colors.hairlineBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          { color: active ? '#111214' : colors.chipInactiveText },
                        ]}
                      >
                        {sp}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Session Notes Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Session Notes
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                placeholder="How did your strides feel?"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  styles.textArea,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textMain,
                  },
                ]}
              />
            </View>

            {/* Primary Save CTA */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSaveSubmit}
              style={[styles.saveActivityBtn, { backgroundColor: colors.volt }]}
            >
              <CheckCircle2 size={20} color="#111214" strokeWidth={2.4} />
              <Text style={styles.saveActivityBtnText}>Save Activity</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  resumeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  discardBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.screenHorizontal,
    gap: 16,
    paddingBottom: 40,
  },
  mapBannerCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  metricTilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricTile: {
    flex: 1,
    minWidth: '47%',
    borderRadius: Spacing.roundedLg,
    padding: 14,
    minHeight: 84,
    justifyContent: 'space-between',
  },
  metricTileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSansSemiBold,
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
  },
  formCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  textInput: {
    borderRadius: Spacing.roundedMd,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: Spacing.minTouchTarget,
    fontSize: 13,
    fontFamily: Typography.fontSans,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  chipsRow: {
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  chipBtnText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  saveActivityBtn: {
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    shadowColor: '#E6FE55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  saveActivityBtnText: {
    color: '#111214',
    fontFamily: Typography.fontSansBold,
    fontSize: 15,
    textTransform: 'uppercase',
  },
});
