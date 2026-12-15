import {
  Award,
  Check,
  ChevronRight,
  Edit3,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Trophy,
  User,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  formatDistance,
  formatDurationCompact,
  formatPace,
  formatTimerMMSS,
} from '../data/runnerData';
import { ThemeColors } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { Typography } from '../theme/typography';
import { ActivityRecord, AppSettings, SportType, UserProfile } from '../types';

interface ProfileScreenProps {
  profile: UserProfile;
  settings: AppSettings;
  activities: ActivityRecord[];
  colors: ThemeColors;
  onUpdateProfile: (next: UserProfile) => void;
  onUpdateSettings: (next: AppSettings) => void;
  onSelectActivity: (activity: ActivityRecord) => void;
  onDeleteActivity: (activityId: string) => void;
  onResetAllData: () => void;
}

export default function ProfileScreen({
  profile,
  settings,
  activities,
  colors,
  onUpdateProfile,
  onUpdateSettings,
  onSelectActivity,
  onDeleteActivity,
  onResetAllData,
}: ProfileScreenProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftLocation, setDraftLocation] = useState(profile.location);
  const [draftWeeklyGoal, setDraftWeeklyGoal] = useState(String(profile.weeklyGoalKm));
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [activityFilter, setActivityFilter] = useState<'All' | SportType>('All');

  const lifetimeStats = useMemo(() => {
    const totalKm = activities.reduce((s, a) => s + a.distanceKm, 0);
    const totalSec = activities.reduce((s, a) => s + a.durationSec, 0);
    const bestPaceSec = activities.reduce((best, a) => {
      if (a.distanceKm <= 0) return best;
      const pace = a.durationSec / a.distanceKm;
      return best === 0 || pace < best ? pace : best;
    }, 0);
    return {
      totalKm,
      totalSec,
      count: activities.length,
      bestPaceSec,
    };
  }, [activities]);

  const personalRecords = useMemo(() => {
    let longestKm = 0;
    let maxElevation = 0;
    let fastest1kSec = Infinity;
    let fastest5kSec = Infinity;
    let fastest10kSec = Infinity;

    for (const act of activities) {
      if (act.distanceKm > longestKm) longestKm = act.distanceKm;
      if (act.elevationGainM > maxElevation) maxElevation = act.elevationGainM;
      if (act.distanceKm >= 1.0) {
        const pace1k = act.durationSec / act.distanceKm;
        if (pace1k < fastest1kSec) fastest1kSec = pace1k;
      }
      if (act.distanceKm >= 5.0) {
        const pace5k = (act.durationSec / act.distanceKm) * 5;
        if (pace5k < fastest5kSec) fastest5kSec = pace5k;
      }
      if (act.distanceKm >= 10.0) {
        const pace10k = (act.durationSec / act.distanceKm) * 10;
        if (pace10k < fastest10kSec) fastest10kSec = pace10k;
      }
    }

    return {
      longestKm: longestKm > 0 ? longestKm : 14.8,
      maxElevation: maxElevation > 0 ? maxElevation : 185,
      fastest1k: fastest1kSec === Infinity ? 285 : Math.round(fastest1kSec),
      fastest5k: fastest5kSec === Infinity ? 1420 : Math.round(fastest5kSec),
      fastest10k: fastest10kSec === Infinity ? 3120 : Math.round(fastest10kSec),
    };
  }, [activities]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'All') return activities;
    return activities.filter((a) => a.sport === activityFilter);
  }, [activities, activityFilter]);

  const handleSaveProfile = () => {
    onUpdateProfile({
      ...profile,
      name: draftName.trim() || profile.name,
      location: draftLocation.trim() || profile.location,
      weeklyGoalKm: Math.max(5, Number(draftWeeklyGoal) || 42),
      bio: draftBio.trim() || profile.bio,
    });
    setEditingProfile(false);
  };

  const toggleSetting = (key: keyof AppSettings) => {
    if (key === 'theme') {
      onUpdateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' });
    } else if (key === 'unit') {
      onUpdateSettings({ ...settings, unit: settings.unit === 'km' ? 'mi' : 'km' });
    } else {
      onUpdateSettings({ ...settings, [key]: !settings[key] });
    }
  };

  const handleResetPress = () => {
    Alert.alert(
      'Reset Athlete Data',
      'This will reset your profile, routes, activities, and settings back to factory defaults. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset All', style: 'destructive', onPress: onResetAllData },
      ]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.screenBottomWithDock }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Athlete Card Header */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.profileHeaderTop}>
          <View
            style={[
              styles.avatarLarge,
              {
                borderColor: colors.isDark ? 'rgba(230,254,85,0.6)' : 'rgba(74,99,0,0.5)',
                backgroundColor: colors.isDark ? 'rgba(230,254,85,0.12)' : 'rgba(230,254,85,0.2)',
              },
            ]}
          >
            <User size={34} color={colors.accentText} />
          </View>
          <View style={styles.profileNameCol}>
            <Text style={[styles.profileTier, { color: colors.accentText }]}>
              {profile.tier} · {profile.location}
            </Text>
            <Text style={[styles.profileName, { color: colors.textMain }]} numberOfLines={1}>
              {profile.name}
            </Text>
            <Text style={[styles.profileBio, { color: colors.textSecondary }]}>
              {profile.bio}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setEditingProfile((v) => !v)}
          style={[
            styles.editProfileBtn,
            {
              backgroundColor: colors.isDark ? '#1C1E22' : '#F4F4F5',
              borderColor: colors.hairlineBorder,
            },
          ]}
        >
          <Edit3 size={15} color={colors.accentText} />
          <Text style={[styles.editProfileBtnText, { color: colors.textMain }]}>
            {editingProfile ? 'Cancel Edit' : 'Edit Profile'}
          </Text>
        </TouchableOpacity>

        {/* Inline Edit Profile Form */}
        {editingProfile && (
          <View style={[styles.editFormContainer, { borderTopColor: colors.hairlineBorder }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Athlete Name</Text>
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Home City</Text>
              <TextInput
                value={draftLocation}
                onChangeText={setDraftLocation}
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Weekly Goal (km)</Text>
              <TextInput
                value={draftWeeklyGoal}
                onChangeText={setDraftWeeklyGoal}
                keyboardType="numeric"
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Training Bio</Text>
              <TextInput
                value={draftBio}
                onChangeText={setDraftBio}
                multiline
                numberOfLines={2}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textMain,
                    minHeight: 64,
                  },
                ]}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSaveProfile}
              style={[styles.saveProfileBtn, { backgroundColor: colors.volt }]}
            >
              <Check size={18} color="#111214" strokeWidth={2.6} />
              <Text style={styles.saveProfileBtnText}>Save Details</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3-Column Lifetime Metrics Strip */}
        <View style={[styles.lifetimeStrip, { borderTopColor: colors.hairlineBorder }]}>
          {/* Lifetime Distance */}
          <View style={[styles.lifetimeCard, { backgroundColor: '#ECFF75' }]}>
            <Text style={[styles.lifetimeLabel, { color: '#111214' }]}>Lifetime Dist</Text>
            <Text style={[styles.lifetimeVal, { color: '#111214' }]}>
              {formatDistance(lifetimeStats.totalKm, settings.unit)} {settings.unit}
            </Text>
          </View>

          {/* Logged Sessions */}
          <View
            style={[
              styles.lifetimeCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Text style={[styles.lifetimeLabel, { color: colors.textSecondary }]}>Sessions</Text>
            <Text style={[styles.lifetimeVal, { color: colors.textMain }]}>
              {lifetimeStats.count}
            </Text>
          </View>

          {/* Best Pace */}
          <View
            style={[
              styles.lifetimeCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Text style={[styles.lifetimeLabel, { color: colors.textSecondary }]}>Best Pace</Text>
            <Text style={[styles.lifetimeVal, { color: colors.textMain }]}>
              {formatPace(lifetimeStats.bestPaceSec, settings.unit)}
            </Text>
          </View>
        </View>
      </View>

      {/* Personal Records (PRs) */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <View style={styles.prHeaderRow}>
          <View style={styles.prTitleRow}>
            <Trophy size={18} color={colors.volt} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Personal Records</Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            All-time benchmark achievements
          </Text>
        </View>

        <View style={styles.prGrid}>
          <View
            style={[
              styles.prCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Text style={[styles.prBadgeLabel, { color: colors.textSecondary }]}>FASTEST 1K</Text>
            <Text style={[styles.prBadgeVal, { color: colors.textMain }]}>
              {formatTimerMMSS(personalRecords.fastest1k)}
            </Text>
            <Text style={[styles.prBadgeSub, { color: colors.volt }]}>PR Benchmark</Text>
          </View>

          <View
            style={[
              styles.prCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Text style={[styles.prBadgeLabel, { color: colors.textSecondary }]}>FASTEST 5K</Text>
            <Text style={[styles.prBadgeVal, { color: colors.textMain }]}>
              {formatDurationCompact(personalRecords.fastest5k)}
            </Text>
            <Text style={[styles.prBadgeSub, { color: colors.volt }]}>Gold Standard</Text>
          </View>

          <View
            style={[
              styles.prCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Text style={[styles.prBadgeLabel, { color: colors.textSecondary }]}>FASTEST 10K</Text>
            <Text style={[styles.prBadgeVal, { color: colors.textMain }]}>
              {formatDurationCompact(personalRecords.fastest10k)}
            </Text>
            <Text style={[styles.prBadgeSub, { color: colors.volt }]}>Endurance PR</Text>
          </View>

          <View
            style={[
              styles.prCard,
              {
                backgroundColor: colors.cardSurface,
                borderColor: colors.hairlineBorder,
              },
            ]}
          >
            <Text style={[styles.prBadgeLabel, { color: colors.textSecondary }]}>LONGEST RUN</Text>
            <Text style={[styles.prBadgeVal, { color: colors.accentText }]}>
              {formatDistance(personalRecords.longestKm, settings.unit)} {settings.unit}
            </Text>
            <Text style={[styles.prBadgeSub, { color: colors.textSecondary }]}>Max Single Run</Text>
          </View>
        </View>
      </View>

      {/* 2. Activities History */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Activities</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
          Complete history of tracked runs, rides, and walks
        </Text>

        {/* Filter Chips */}
        <View style={styles.filterTabsRow}>
          {(['All', 'Run', 'Ride', 'Walk'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActivityFilter(tab)}
              style={[
                styles.filterTabBtn,
                activityFilter === tab && { backgroundColor: colors.volt },
              ]}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: activityFilter === tab ? '#111214' : colors.textSecondary },
                  activityFilter === tab && styles.boldText,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {filteredActivities.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No {activityFilter === 'All' ? '' : activityFilter} activities logged yet.
          </Text>
        ) : (
          <View style={styles.activityList}>
            {filteredActivities.map((act) => (
              <View
                key={act.id}
                style={[styles.activityRow, { borderBottomColor: colors.hairlineBorder }]}
              >
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => onSelectActivity(act)}
                  style={styles.activityMainPress}
                >
                  <View style={styles.activityTextCol}>
                    <Text style={[styles.actTitle, { color: colors.textMain }]} numberOfLines={1}>
                      {act.title}
                    </Text>
                    <Text style={[styles.actMeta, { color: colors.textSecondary }]}>
                      {act.sport} · {act.dateLabel} · {formatDistance(act.distanceKm, settings.unit)} {settings.unit}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => onDeleteActivity(act.id)}
                  style={styles.deleteActBtn}
                  accessibilityLabel="Delete activity"
                >
                  <Trash2 size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 3. More & Settings */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>More & Settings</Text>

        <View style={styles.settingsList}>
          {/* Appearance Toggle */}
          <View style={[styles.settingRow, { borderBottomColor: colors.hairlineBorder }]}>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textMain }]}>Appearance</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                {settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => toggleSetting('theme')}
              style={[
                styles.themeToggleBtn,
                {
                  backgroundColor: colors.isDark ? '#1C1E22' : '#F4F4F5',
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              {settings.theme === 'dark' ? (
                <Moon size={16} color={colors.volt} />
              ) : (
                <Sun size={16} color="#F59E0B" />
              )}
              <Text style={[styles.themeToggleText, { color: colors.textMain }]}>
                {settings.theme === 'dark' ? 'Dark' : 'Light'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Unit Toggle */}
          <View style={[styles.settingRow, { borderBottomColor: colors.hairlineBorder }]}>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textMain }]}>Distance Units</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Metric (km) or Imperial (mi)
              </Text>
            </View>
            <View
              style={[
                styles.unitToggleGroup,
                {
                  backgroundColor: colors.isDark ? '#111214' : '#F4F4F5',
                  borderColor: colors.hairlineBorder,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => onUpdateSettings({ ...settings, unit: 'km' })}
                style={[styles.unitBtn, settings.unit === 'km' && { backgroundColor: colors.volt }]}
              >
                <Text
                  style={[
                    styles.unitBtnText,
                    { color: settings.unit === 'km' ? '#111214' : colors.textSecondary },
                  ]}
                >
                  km
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onUpdateSettings({ ...settings, unit: 'mi' })}
                style={[styles.unitBtn, settings.unit === 'mi' && { backgroundColor: colors.volt }]}
              >
                <Text
                  style={[
                    styles.unitBtnText,
                    { color: settings.unit === 'mi' ? '#111214' : colors.textSecondary },
                  ]}
                >
                  mi
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Audio Pace Cues */}
          <View style={[styles.settingRow, { borderBottomColor: colors.hairlineBorder }]}>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textMain }]}>Audio Pace Cues</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Periodic split callouts during active tracking
              </Text>
            </View>
            <Switch
              value={settings.audioPaceCues}
              onValueChange={() => toggleSetting('audioPaceCues')}
              trackColor={{ false: colors.hairlineBorder, true: colors.volt }}
              thumbColor={colors.isDark ? '#FFFFFF' : '#111214'}
            />
          </View>

          {/* Auto-Pause */}
          <View style={[styles.settingRow, { borderBottomColor: colors.hairlineBorder }]}>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textMain }]}>Auto-Pause on Stop</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Automatically pause timer at road crossings
              </Text>
            </View>
            <Switch
              value={settings.autoPause}
              onValueChange={() => toggleSetting('autoPause')}
              trackColor={{ false: colors.hairlineBorder, true: colors.volt }}
              thumbColor={colors.isDark ? '#FFFFFF' : '#111214'}
            />
          </View>

          {/* High Contrast Map */}
          <View style={[styles.settingRow, { borderBottomColor: colors.hairlineBorder }]}>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingLabel, { color: colors.textMain }]}>High Contrast Map</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Boost street & shoreline visibility on vector maps
              </Text>
            </View>
            <Switch
              value={settings.highContrastMap}
              onValueChange={() => toggleSetting('highContrastMap')}
              trackColor={{ false: colors.hairlineBorder, true: colors.volt }}
              thumbColor={colors.isDark ? '#FFFFFF' : '#111214'}
            />
          </View>

          {/* Reset All Data Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleResetPress}
            style={[
              styles.resetBtn,
              {
                backgroundColor: colors.isDark ? '#1C1E22' : '#FEE2E2',
                borderColor: colors.isDark ? 'rgba(239,68,68,0.3)' : '#FCA5A5',
              },
            ]}
          >
            <RotateCcw size={16} color="#EF4444" />
            <Text style={styles.resetBtnText}>Restore Default Athlete Data</Text>
          </TouchableOpacity>
        </View>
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
  profileHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileNameCol: {
    flex: 1,
    gap: 2,
  },
  profileTier: {
    fontSize: 11,
    fontFamily: Typography.fontSansSemiBold,
  },
  profileName: {
    fontSize: 24,
    fontFamily: Typography.fontSansBold,
  },
  profileBio: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    lineHeight: 16,
    marginTop: 2,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    minHeight: Spacing.minTouchTarget,
    borderRadius: 9999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  editProfileBtnText: {
    fontSize: 12,
    fontFamily: Typography.fontSansSemiBold,
  },
  editFormContainer: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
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
  saveProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: Spacing.primaryButtonHeight,
    borderRadius: 9999,
    marginTop: 6,
  },
  saveProfileBtnText: {
    color: '#111214',
    fontFamily: Typography.fontSansBold,
    fontSize: 14,
  },
  lifetimeStrip: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  lifetimeCard: {
    flex: 1,
    borderRadius: Spacing.roundedLg,
    padding: 12,
    minHeight: 74,
    justifyContent: 'space-between',
  },
  lifetimeLabel: {
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
  },
  lifetimeVal: {
    fontFamily: Typography.fontDisplay,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Typography.fontSansBold,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fontSans,
    marginTop: -8,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  filterTabText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  boldText: {
    fontFamily: Typography.fontSansBold,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: Typography.fontSans,
    paddingVertical: 16,
    textAlign: 'center',
  },
  activityList: {
    gap: 2,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  activityMainPress: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  activityTextCol: {
    flex: 1,
  },
  actTitle: {
    fontSize: 14,
    fontFamily: Typography.fontSansSemiBold,
  },
  actMeta: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  deleteActBtn: {
    padding: 8,
  },
  settingsList: {
    gap: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  settingTextCol: {
    flex: 1,
    paddingRight: 16,
  },
  settingLabel: {
    fontSize: 14,
    fontFamily: Typography.fontSansSemiBold,
  },
  settingSub: {
    fontSize: 11,
    fontFamily: Typography.fontSans,
    marginTop: 2,
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  themeToggleText: {
    fontSize: 12,
    fontFamily: Typography.fontSansMedium,
  },
  unitToggleGroup: {
    flexDirection: 'row',
    borderRadius: 9999,
    borderWidth: 1,
    padding: 3,
  },
  unitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  unitBtnText: {
    fontSize: 11,
    fontFamily: Typography.fontSansBold,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: Spacing.minTouchTarget,
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    marginTop: 8,
  },
  resetBtnText: {
    color: '#EF4444',
    fontSize: 13,
    fontFamily: Typography.fontSansSemiBold,
  },
  prHeaderRow: {
    gap: 4,
  },
  prTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  prCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: Spacing.roundedLg,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  prBadgeLabel: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 0.5,
  },
  prBadgeVal: {
    fontFamily: Typography.fontDisplay,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  prBadgeSub: {
    fontSize: 10,
    fontFamily: Typography.fontSansMedium,
  },
});
