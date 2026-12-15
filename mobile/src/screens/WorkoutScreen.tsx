import {
  Bike,
  Check,
  ChevronsRight,
  Dumbbell,
  Flame,
  Footprints,
  Mountain,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Waves,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import {
  AppSettings,
  DifficultyLevel,
  SportType,
  WorkoutPlan,
} from '../types';

interface WorkoutScreenProps {
  workouts: WorkoutPlan[];
  settings: AppSettings;
  colors: ThemeColors;
  onCreateWorkout: (workout: WorkoutPlan) => void;
  onUpdateWorkout: (workout: WorkoutPlan) => void;
  onDeleteWorkout: (workoutId: string) => void;
  onStartWorkout: (workout: WorkoutPlan) => void;
}

const PRIMARY_SPORTS: SportType[] = ['Run', 'Ride', 'Walk'];
const MORE_SPORTS: SportType[] = ['Trail Run', 'HIIT Sprint', 'Treadmill', 'Rowing', 'Hiking'];
const ALL_FORM_SPORTS: SportType[] = [...PRIMARY_SPORTS, ...MORE_SPORTS];

function SportIcon({
  sport,
  size = 16,
  color,
}: {
  sport: SportType;
  size?: number;
  color: string;
}) {
  switch (sport) {
    case 'Ride':
      return <Bike size={size} color={color} />;
    case 'Trail Run':
    case 'Hiking':
      return <Mountain size={size} color={color} />;
    case 'Rowing':
      return <Waves size={size} color={color} />;
    case 'HIIT Sprint':
      return <Flame size={size} color={color} />;
    case 'Treadmill':
      return <Dumbbell size={size} color={color} />;
    default:
      return <Footprints size={size} color={color} />;
  }
}

export default function WorkoutScreen({
  workouts,
  settings,
  colors,
  onCreateWorkout,
  onUpdateWorkout,
  onDeleteWorkout,
  onStartWorkout,
}: WorkoutScreenProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const [selectedSport, setSelectedSport] = useState<'All' | SportType>('Run');
  const [showMoreSports, setShowMoreSports] = useState(false);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string>(workouts[0]?.id ?? '');
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [workoutPendingDelete, setWorkoutPendingDelete] = useState<WorkoutPlan | null>(null);

  // Workout Builder / Editor Form State
  const [formTitle, setFormTitle] = useState('');
  const [formSport, setFormSport] = useState<SportType>('Run');
  const [formLevel, setFormLevel] = useState<DifficultyLevel>('Moderate');
  const [formTargetType, setFormTargetType] = useState<'Distance' | 'Duration' | 'Intervals'>('Distance');
  const [formTargetValue, setFormTargetValue] = useState(settings.unit === 'mi' ? '5.0 mi' : '8.0 km');
  const [formDurationMin, setFormDurationMin] = useState('45');
  const [formWarmup, setFormWarmup] = useState(true);
  const [formDescription, setFormDescription] = useState('');
  const [formIsCustom, setFormIsCustom] = useState(true);

  const visibleWorkouts = useMemo(() => {
    if (selectedSport === 'All') return workouts;
    const matches = workouts.filter((w) => w.sport === selectedSport);
    return matches.length > 0 ? matches : workouts;
  }, [workouts, selectedSport]);

  const activeWorkout =
    workouts.find((w) => w.id === selectedWorkoutId) ?? visibleWorkouts[0] ?? workouts[0];

  const handleSelectSport = (sport: 'All' | SportType) => {
    setSelectedSport(sport);
    const firstMatch =
      sport === 'All' ? workouts[0] : workouts.find((w) => w.sport === sport);
    if (firstMatch) {
      setSelectedWorkoutId(firstMatch.id);
    }
  };

  const openCreateModal = () => {
    setEditingWorkoutId(null);
    setFormTitle('');
    setFormSport(selectedSport === 'All' ? 'Run' : selectedSport);
    setFormLevel('Moderate');
    setFormTargetType('Distance');
    setFormTargetValue(settings.unit === 'mi' ? '5.0 mi' : '8.0 km');
    setFormDurationMin('45');
    setFormWarmup(true);
    setFormDescription('');
    setFormIsCustom(true);
    setShowWorkoutModal(true);
  };

  const openEditModal = (workout: WorkoutPlan) => {
    setEditingWorkoutId(workout.id);
    setFormTitle(workout.title);
    setFormSport(workout.sport);
    setFormLevel(workout.level);
    setFormTargetType(workout.targetType);
    setFormTargetValue(workout.targetValue);
    setFormDurationMin(String(workout.durationMin));
    setFormWarmup(workout.warmupCooldown);
    setFormDescription(workout.description);
    setFormIsCustom(Boolean(workout.isCustom));
    setShowWorkoutModal(true);
  };

  const handleSaveWorkout = () => {
    const trimmedTitle = formTitle.trim() || `Custom ${formSport}`;
    const parsedDuration = Math.max(1, Number.parseInt(formDurationMin, 10) || 30);
    const cleanTarget = formTargetValue.trim() || `${parsedDuration} min`;
    const cleanDescription =
      formDescription.trim() ||
      `${formLevel} ${formSport.toLowerCase()} session targeting ${cleanTarget}.`;

    if (editingWorkoutId) {
      const updatedWorkout: WorkoutPlan = {
        id: editingWorkoutId,
        title: trimmedTitle,
        description: cleanDescription,
        sport: formSport,
        level: formLevel,
        durationMin: parsedDuration,
        targetType: formTargetType,
        targetValue: cleanTarget,
        warmupCooldown: formWarmup,
        isCustom: formIsCustom,
      };
      onUpdateWorkout(updatedWorkout);
      setSelectedWorkoutId(updatedWorkout.id);
      if (selectedSport !== 'All' && selectedSport !== updatedWorkout.sport) {
        setSelectedSport(updatedWorkout.sport);
      }
    } else {
      const newWorkout: WorkoutPlan = {
        id: `custom-${Date.now()}`,
        title: trimmedTitle,
        description: cleanDescription,
        sport: formSport,
        level: formLevel,
        durationMin: parsedDuration,
        targetType: formTargetType,
        targetValue: cleanTarget,
        warmupCooldown: formWarmup,
        isCustom: true,
      };
      onCreateWorkout(newWorkout);
      setSelectedSport(formSport);
      setSelectedWorkoutId(newWorkout.id);
    }

    setShowWorkoutModal(false);
    setEditingWorkoutId(null);
  };

  const confirmDeleteWorkout = () => {
    if (!workoutPendingDelete) return;
    onDeleteWorkout(workoutPendingDelete.id);
    setWorkoutPendingDelete(null);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.screenBottomWithDock }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header + Sport Tabs */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>What's Your Goal?</Text>
        <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
          Select a sport, pick a structured training block, or build your own custom workout.
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openCreateModal}
          style={[
            styles.customBuilderBtn,
            {
              backgroundColor: colors.isDark ? '#1C1E22' : '#F4F4F5',
              borderColor: colors.hairlineBorder,
            },
          ]}
        >
          <Plus size={16} color={colors.accentText} />
          <Text style={[styles.customBuilderBtnText, { color: colors.textMain }]}>
            Create Custom Workout
          </Text>
        </TouchableOpacity>

        {/* Primary Sport Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sportsRow}>
          <TouchableOpacity
            onPress={() => handleSelectSport('All')}
            style={[
              styles.sportChip,
              {
                backgroundColor: selectedSport === 'All' ? colors.volt : colors.chipInactiveBg,
                borderColor: selectedSport === 'All' ? colors.volt : colors.hairlineBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.sportChipText,
                { color: selectedSport === 'All' ? '#111214' : colors.chipInactiveText },
                selectedSport === 'All' && styles.boldText,
              ]}
            >
              All Sports
            </Text>
          </TouchableOpacity>

          {PRIMARY_SPORTS.map((sport) => {
            const active = selectedSport === sport;
            return (
              <TouchableOpacity
                key={sport}
                onPress={() => handleSelectSport(sport)}
                style={[
                  styles.sportChip,
                  {
                    backgroundColor: active ? colors.volt : colors.chipInactiveBg,
                    borderColor: active ? colors.volt : colors.hairlineBorder,
                  },
                ]}
              >
                <SportIcon sport={sport} color={active ? '#111214' : colors.textSecondary} />
                <Text
                  style={[
                    styles.sportChipText,
                    { color: active ? '#111214' : colors.chipInactiveText },
                    active && styles.boldText,
                  ]}
                >
                  {sport}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            onPress={() => setShowMoreSports((v) => !v)}
            style={[
              styles.sportChip,
              {
                backgroundColor: showMoreSports ? (colors.isDark ? '#FFFFFF' : '#111214') : colors.chipInactiveBg,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Sparkles size={14} color={showMoreSports ? (colors.isDark ? '#111214' : '#FFFFFF') : colors.textSecondary} />
            <Text
              style={[
                styles.sportChipText,
                { color: showMoreSports ? (colors.isDark ? '#111214' : '#FFFFFF') : colors.chipInactiveText },
                showMoreSports && styles.boldText,
              ]}
            >
              More Sports
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Expanded More Sports */}
        {showMoreSports && (
          <View style={[styles.moreSportsTray, { borderTopColor: colors.hairlineBorder }]}>
            {MORE_SPORTS.map((sport) => {
              const active = selectedSport === sport;
              return (
                <TouchableOpacity
                  key={sport}
                  onPress={() => handleSelectSport(sport)}
                  style={[
                    styles.moreSportChip,
                    {
                      backgroundColor: active ? colors.volt : colors.chipInactiveBg,
                      borderColor: active ? colors.volt : colors.hairlineBorder,
                    },
                  ]}
                >
                  <SportIcon sport={sport} size={14} color={active ? '#111214' : colors.textSecondary} />
                  <Text
                    style={[
                      styles.moreSportChipText,
                      { color: active ? '#111214' : colors.chipInactiveText },
                      active && styles.boldText,
                    ]}
                  >
                    {sport}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* 2. Workout Deck Cards */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.deckHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Workout Deck</Text>
          <Text style={[styles.deckCountText, { color: colors.textSecondary }]}>
            {visibleWorkouts.length} {visibleWorkouts.length === 1 ? 'workout' : 'workouts'}
          </Text>
        </View>

        {visibleWorkouts.length === 0 ? (
          <View style={styles.emptyDeckBox}>
            <Text style={[styles.emptyDeckTitle, { color: colors.textMain }]}>
              No workouts in your deck
            </Text>
            <Text style={[styles.emptyDeckSub, { color: colors.textSecondary }]}>
              Tap "Create Custom Workout" above to build a new training plan.
            </Text>
          </View>
        ) : (
          <View style={styles.workoutDeckList}>
            {visibleWorkouts.map((w) => {
              const isSelected = w.id === activeWorkout?.id;
              return (
                <TouchableOpacity
                  key={w.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedWorkoutId(w.id)}
                  style={[
                    styles.workoutCard,
                    isSelected
                      ? { backgroundColor: '#ECFF75', borderColor: '#ECFF75' }
                      : { backgroundColor: colors.cardSurface, borderColor: colors.hairlineBorder },
                  ]}
                >
                  <View style={styles.workoutCardHeader}>
                    <View style={styles.workoutTitleCol}>
                      <Text
                        style={[
                          styles.workoutTitle,
                          { color: isSelected ? '#111214' : colors.textMain },
                        ]}
                        numberOfLines={1}
                      >
                        {w.title}
                      </Text>
                      <Text
                        style={[
                          styles.workoutMeta,
                          { color: isSelected ? 'rgba(17,18,20,0.7)' : colors.textSecondary },
                        ]}
                      >
                        {w.sport} · {w.durationMin} min
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.levelBadge,
                        {
                          backgroundColor: isSelected
                            ? 'rgba(17,18,20,0.1)'
                            : colors.isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.levelBadgeText,
                          { color: isSelected ? '#111214' : colors.textSecondary },
                        ]}
                      >
                        {w.level}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.workoutDesc,
                      { color: isSelected ? 'rgba(17,18,20,0.85)' : colors.textSecondary },
                    ]}
                    numberOfLines={2}
                  >
                    {w.description}
                  </Text>

                  <View style={styles.cardFooterRow}>
                    <View style={styles.targetRow}>
                      <Text
                        style={[
                          styles.targetLabel,
                          { color: isSelected ? 'rgba(17,18,20,0.7)' : colors.textMuted },
                        ]}
                      >
                        Target:
                      </Text>
                      <Text
                        style={[
                          styles.targetVal,
                          { color: isSelected ? '#111214' : colors.textMain },
                        ]}
                      >
                        {w.targetValue}
                      </Text>
                    </View>

                    {/* Minimalist Edit & Delete Icon Actions */}
                    <View style={styles.cardActionsGroup}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          openEditModal(w);
                        }}
                        style={[
                          styles.cardIconBtn,
                          {
                            backgroundColor: isSelected
                              ? 'rgba(17,18,20,0.09)'
                              : colors.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(17,18,20,0.05)',
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${w.title}`}
                      >
                        <Pencil
                          size={14}
                          color={isSelected ? '#111214' : colors.textSecondary}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.7}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          setWorkoutPendingDelete(w);
                        }}
                        style={[
                          styles.cardIconBtn,
                          {
                            backgroundColor: isSelected
                              ? 'rgba(220,38,38,0.12)'
                              : colors.isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${w.title}`}
                      >
                        <Trash2
                          size={14}
                          color={isSelected ? '#B91C1C' : '#EF4444'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* 3. Active Workout Summary & Start CTA */}
      {activeWorkout && (
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.cardSurface,
              borderColor: colors.hairlineBorder,
            },
          ]}
        >
          <View style={styles.summaryTopRow}>
            <View style={styles.summaryTitleWrapper}>
              <Text style={[styles.summaryTitle, { color: colors.textMain }]}>
                {activeWorkout.title}
              </Text>
              <Text style={[styles.summarySport, { color: colors.textSecondary }]}>
                {activeWorkout.sport} · {activeWorkout.level} · {activeWorkout.durationMin} min
              </Text>
            </View>
          </View>

          <Text style={[styles.summaryDesc, { color: colors.textSecondary }]}>
            {activeWorkout.description}
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onStartWorkout(activeWorkout)}
            style={styles.startWorkoutBtn}
            accessibilityLabel="Start Your Run"
          >
            <Text style={styles.startWorkoutBtnText}>START YOUR RUN</Text>
            <ChevronsRight size={22} color="#111214" strokeWidth={2.8} />
          </TouchableOpacity>
        </View>
      )}

      {/* 4. Create / Edit Workout Modal */}
      <Modal
        visible={showWorkoutModal}
        transparent={false}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowWorkoutModal(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: colors.canvas }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalHeader,
              {
                paddingTop: topInset > 0 ? topInset + 10 : 18,
                borderBottomColor: colors.hairlineBorder,
              },
            ]}
          >
            <View>
              <Text style={[styles.builderTitle, { color: colors.textMain }]}>
                {editingWorkoutId ? 'Edit Workout' : 'Create Custom Workout'}
              </Text>
              <Text style={[styles.builderSub, { color: colors.textSecondary }]}>
                Configure sport, duration, target, difficulty, and description
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowWorkoutModal(false)}
              style={[
                styles.modalCloseBtn,
                {
                  backgroundColor: colors.cardSurface,
                  borderColor: colors.hairlineBorder,
                },
              ]}
              accessibilityLabel="Close workout form"
            >
              <X size={18} color={colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.modalScrollContent,
              { paddingBottom: bottomInset + 24 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Title */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Workout Name</Text>
              <TextInput
                value={formTitle}
                onChangeText={setFormTitle}
                placeholder="e.g. Threshold 5K Pyramid"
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

            {/* Sport Selection Chips */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Sport Type</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.formPillsRow}
              >
                {ALL_FORM_SPORTS.map((sp) => (
                  <TouchableOpacity
                    key={sp}
                    onPress={() => setFormSport(sp)}
                    style={[
                      styles.formPill,
                      {
                        backgroundColor: formSport === sp ? colors.volt : colors.chipInactiveBg,
                        borderColor: formSport === sp ? colors.volt : colors.hairlineBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.formPillText,
                        { color: formSport === sp ? '#111214' : colors.chipInactiveText },
                      ]}
                    >
                      {sp}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Duration & Target Goal Row */}
            <View style={styles.twoColRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Duration (min)</Text>
                <TextInput
                  value={formDurationMin}
                  onChangeText={(txt) => setFormDurationMin(txt.replace(/[^0-9]/g, ''))}
                  keyboardType="numeric"
                  placeholder="45"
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

              <View style={[styles.inputGroup, { flex: 1.4 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Target Goal</Text>
                <TextInput
                  value={formTargetValue}
                  onChangeText={setFormTargetValue}
                  placeholder="e.g. 10.0 km or 8 x 90s"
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
            </View>

            {/* Difficulty Level Chips */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Difficulty</Text>
              <View style={styles.formPillsRow}>
                {(['Easy', 'Moderate', 'Hard'] as DifficultyLevel[]).map((lvl) => (
                  <TouchableOpacity
                    key={lvl}
                    onPress={() => setFormLevel(lvl)}
                    style={[
                      styles.formPill,
                      {
                        backgroundColor: formLevel === lvl ? colors.volt : colors.chipInactiveBg,
                        borderColor: formLevel === lvl ? colors.volt : colors.hairlineBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.formPillText,
                        { color: formLevel === lvl ? '#111214' : colors.chipInactiveText },
                      ]}
                    >
                      {lvl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Description</Text>
              <TextInput
                value={formDescription}
                onChangeText={setFormDescription}
                placeholder="Describe intervals, pace zones, or session focus..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                style={[
                  styles.textInput,
                  styles.textAreaInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textMain,
                  },
                ]}
              />
            </View>

            {/* Warmup Switch */}
            <View style={styles.switchRow}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Include Warmup & Cooldown
              </Text>
              <Switch
                value={formWarmup}
                onValueChange={setFormWarmup}
                trackColor={{ false: colors.hairlineBorder, true: colors.volt }}
                thumbColor={colors.isDark ? '#FFFFFF' : '#111214'}
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSaveWorkout}
              style={[styles.saveCustomBtn, { backgroundColor: colors.volt }]}
            >
              <Check size={18} color="#111214" strokeWidth={2.6} />
              <Text style={styles.saveCustomBtnText}>
                {editingWorkoutId ? 'Save Changes' : 'Save Workout'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* 5. Delete Confirmation Modal */}
      <Modal
        visible={Boolean(workoutPendingDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setWorkoutPendingDelete(null)}
      >
        <View style={styles.confirmOverlay}>
          <View
            style={[
              styles.confirmCard,
              {
                backgroundColor: colors.isDark ? '#18191D' : '#FFFFFF',
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: colors.textMain }]}>
              Delete Workout?
            </Text>
            <Text style={[styles.confirmMsg, { color: colors.textSecondary }]}>
              Remove "{workoutPendingDelete?.title}" from your Workout Deck? This cannot be undone.
            </Text>

            <View style={styles.confirmBtnRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setWorkoutPendingDelete(null)}
                style={[
                  styles.confirmCancelBtn,
                  {
                    backgroundColor: colors.isDark ? '#23252A' : '#F4F4F5',
                    borderColor: colors.hairlineBorder,
                  },
                ]}
              >
                <Text style={[styles.confirmCancelText, { color: colors.textMain }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={confirmDeleteWorkout}
                style={styles.confirmDeleteBtn}
              >
                <Trash2 size={15} color="#FFFFFF" />
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  customBuilderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    minHeight: Spacing.minTouchTarget,
    borderRadius: 9999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  customBuilderBtnText: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  sportsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  sportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  sportChipText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  boldText: {
    fontFamily: Typography.fontSansBold,
  },
  moreSportsTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  moreSportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  moreSportChipText: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  deckHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deckCountText: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
  },
  emptyDeckBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  emptyDeckTitle: {
    fontSize: 14,
    fontFamily: Typography.fontSansBold,
  },
  emptyDeckSub: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  workoutDeckList: {
    gap: 12,
  },
  workoutCard: {
    borderRadius: Spacing.roundedLg,
    borderWidth: 1.5,
    padding: 16,
    gap: 8,
  },
  workoutCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  workoutTitleCol: {
    flex: 1,
  },
  workoutTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  workoutMeta: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  levelBadgeText: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
    textTransform: 'uppercase',
  },
  workoutDesc: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    lineHeight: 16,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 8,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  targetLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
  },
  targetVal: {
    fontSize: 12,
    fontFamily: Typography.fontMonoBold,
  },
  cardActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: Spacing.p5,
    gap: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryTitleWrapper: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 18,
    fontFamily: Typography.fontSansBold,
  },
  summarySport: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  summaryDesc: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    lineHeight: 17,
  },
  startWorkoutBtn: {
    backgroundColor: '#E6FE55',
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#E6FE55',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 8,
    marginTop: 4,
  },
  startWorkoutBtnText: {
    color: '#111214',
    fontFamily: Typography.fontDisplay,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenHorizontal,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    padding: Spacing.screenHorizontal,
    gap: 16,
  },
  builderTitle: {
    fontSize: 18,
    fontFamily: Typography.fontSansBold,
  },
  builderSub: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  inputGroup: {
    gap: 6,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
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
  textAreaInput: {
    minHeight: 84,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  formPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  formPillText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  saveCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    marginTop: 6,
  },
  saveCustomBtnText: {
    color: '#111214',
    fontFamily: Typography.fontSansBold,
    fontSize: 14,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Spacing.roundedXl,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  confirmTitle: {
    fontSize: 17,
    fontFamily: Typography.fontSansBold,
  },
  confirmMsg: {
    fontSize: 13,
    fontFamily: Typography.fontSans,
    lineHeight: 19,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  confirmCancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontSize: 13,
    fontFamily: Typography.fontSansSemiBold,
  },
  confirmDeleteBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9999,
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Typography.fontSansBold,
  },
});
