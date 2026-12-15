import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppLoader from './src/components/AppLoader';
import BrandHeader from './src/components/BrandHeader';
import FloatingNav from './src/components/FloatingNav';
import Toast from './src/components/Toast';
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_ACTIVITIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROFILE,
  INITIAL_ROUTES,
  INITIAL_SETTINGS,
  INITIAL_WORKOUTS,
} from './src/data/runnerData';
import ActivityDetailModal from './src/screens/ActivityDetailModal';
import HomeScreen from './src/screens/HomeScreen';
import LiveRunModal from './src/screens/LiveRunModal';
import MapsScreen from './src/screens/MapsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import Replay3DModal from './src/screens/Replay3DModal';
import WorkoutScreen from './src/screens/WorkoutScreen';
import { getThemeColors } from './src/theme/colors';
import {
  AchievementItem,
  ActivityRecord,
  AppSettings,
  NotificationItem,
  RunnerRoute,
  SportType,
  TabId,
  UserProfile,
  WorkoutPlan,
} from './src/types';

const STORAGE_KEY = 'stride_runner_app_v2';

interface PersistedState {
  profile: UserProfile;
  settings: AppSettings;
  routes: RunnerRoute[];
  activities: ActivityRecord[];
  workouts: WorkoutPlan[];
  achievements: AchievementItem[];
  notifications: NotificationItem[];
}

interface ActiveSessionConfig {
  sport: SportType;
  title: string;
  route: RunnerRoute;
  workout?: WorkoutPlan;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    'BarlowCondensed-ExtraBold': require('@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf'),
    'BarlowCondensed-Bold': require('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
    'PlusJakartaSans-Regular': require('@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf'),
    'PlusJakartaSans-Medium': require('@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf'),
    'PlusJakartaSans-SemiBold': require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
    'PlusJakartaSans-Bold': require('@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf'),
    'JetBrainsMono-Medium': require('@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf'),
    'JetBrainsMono-Bold': require('@expo-google-fonts/jetbrains-mono/700Bold/JetBrainsMono_700Bold.ttf'),
  });

  const [showLoader, setShowLoader] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('home');

  // Inject Google Fonts and CSS Variables on web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const linkId = 'google-fonts-link';
      if (!document.getElementById(linkId)) {
        const link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,400;0,600;0,700;0,800;0,900;1,700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap';
        document.head.appendChild(link);
      }

      const styleId = 'custom-font-variables';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
          :root {
            --font-display: "Barlow Condensed", sans-serif;
            --font-sans: "Plus Jakarta Sans", system-ui, sans-serif;
            --font-mono: "JetBrains Mono", monospace;
          }
          body, input, textarea, button, select {
            font-family: var(--font-sans);
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);
  const [state, setState] = useState<PersistedState>({
    profile: INITIAL_PROFILE,
    settings: INITIAL_SETTINGS,
    routes: INITIAL_ROUTES,
    activities: INITIAL_ACTIVITIES,
    workouts: INITIAL_WORKOUTS,
    achievements: INITIAL_ACHIEVEMENTS,
    notifications: INITIAL_NOTIFICATIONS,
  });
  const [liveSession, setLiveSession] = useState<ActiveSessionConfig | null>(null);
  const [inspectedActivity, setInspectedActivity] = useState<ActivityRecord | null>(null);
  const [replayRoute, setReplayRoute] = useState<RunnerRoute | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  // Load persisted storage on mount
  useEffect(() => {
    async function loadState() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState((prev) => ({
            profile: parsed.profile ?? prev.profile,
            settings: { ...prev.settings, ...parsed.settings },
            routes: parsed.routes?.length ? parsed.routes : prev.routes,
            activities: Array.isArray(parsed.activities) ? parsed.activities : prev.activities,
            workouts: Array.isArray(parsed.workouts) ? parsed.workouts : prev.workouts,
            achievements: parsed.achievements ?? prev.achievements,
            notifications: parsed.notifications ?? prev.notifications,
          }));
        }
      } catch {
        // Fallback silently to initial data
      } finally {
        setHasHydrated(true);
      }
    }
    loadState();
  }, []);

  // Save state updates once initial hydration completes
  useEffect(() => {
    if (!hasHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hasHydrated]);

  const colors = getThemeColors(state.settings.theme);

  const handleLoaderComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  const handleStartQuickRun = () => {
    setLiveSession({
      sport: 'Run',
      title: 'Quick Run Session',
      route: state.routes[0] ?? INITIAL_ROUTES[0],
    });
  };

  const handleStartRouteRun = (route: RunnerRoute) => {
    setLiveSession({
      sport: 'Run',
      title: route.name,
      route,
    });
  };

  const handleStartWorkout = (workout: WorkoutPlan) => {
    const route = state.routes[0] ?? INITIAL_ROUTES[0];
    setLiveSession({
      sport: workout.sport,
      title: workout.title,
      route,
      workout,
    });
  };

  const handleFinishSession = (newActivity: ActivityRecord) => {
    setState((prev) => ({
      ...prev,
      activities: [newActivity, ...prev.activities],
    }));
    setLiveSession(null);
    showToast(`Saved ${newActivity.title}`);
  };

  const handleToggleSaveRoute = (routeId: string) => {
    setState((prev) => ({
      ...prev,
      routes: prev.routes.map((r) => (r.id === routeId ? { ...r, saved: !r.saved } : r)),
    }));
  };

  const handleCreateWorkout = (workout: WorkoutPlan) => {
    setState((prev) => ({
      ...prev,
      workouts: [workout, ...prev.workouts],
    }));
    showToast(`Added custom workout "${workout.title}"`);
  };

  const handleUpdateWorkout = (updatedWorkout: WorkoutPlan) => {
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) => (w.id === updatedWorkout.id ? updatedWorkout : w)),
    }));
    showToast(`Updated "${updatedWorkout.title}"`);
  };

  const handleDeleteWorkout = (workoutId: string) => {
    const target = state.workouts.find((w) => w.id === workoutId);
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== workoutId),
    }));
    if (target) {
      showToast(`Deleted "${target.title}"`);
    }
  };

  const handleDeleteActivity = (activityId: string) => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== activityId),
    }));
  };

  const handleMarkNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleResetAllData = () => {
    const fresh: PersistedState = {
      profile: INITIAL_PROFILE,
      settings: INITIAL_SETTINGS,
      routes: INITIAL_ROUTES,
      activities: INITIAL_ACTIVITIES,
      workouts: INITIAL_WORKOUTS,
      achievements: INITIAL_ACHIEVEMENTS,
      notifications: INITIAL_NOTIFICATIONS,
    };
    setState(fresh);
    showToast('Restored default athlete profile');
  };

  const getRouteForActivity = (act: ActivityRecord): RunnerRoute => {
    return (
      state.routes.find((r) => r.id === act.routeId) ??
      state.routes[0] ??
      INITIAL_ROUTES[0]
    );
  };

  return (
    <SafeAreaProvider style={[styles.root, { backgroundColor: colors.canvas }]}>
      <View style={[styles.safeArea, { backgroundColor: colors.canvas }]}>
        <StatusBar style={colors.isDark ? 'light' : 'dark'} />

      {/* Animated Splash Loader */}
      {showLoader && <AppLoader colors={colors} onComplete={handleLoaderComplete} />}

      {/* Main Container */}
      <View style={styles.contentContainer}>
        {/* Top Brand Header */}
        {!liveSession && !inspectedActivity && (
          <BrandHeader colors={colors} onPress={() => setActiveTab('home')} />
        )}

        {/* Tab Views */}
        {activeTab === 'home' && (
          <HomeScreen
            profile={state.profile}
            settings={state.settings}
            activities={state.activities}
            notifications={state.notifications}
            colors={colors}
            onStartRun={handleStartQuickRun}
            onSelectActivity={(act) => setInspectedActivity(act)}
            onOpenProfile={() => setActiveTab('profile')}
            onOpenMaps={() => setActiveTab('maps')}
            onMarkAllRead={handleMarkNotificationsRead}
            onUpdateGoal={(newGoalKm) =>
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, weeklyGoalKm: newGoalKm },
              }))
            }
          />
        )}

        {activeTab === 'maps' && (
          <MapsScreen
            routes={state.routes}
            activities={state.activities}
            settings={state.settings}
            colors={colors}
            onToggleSaveRoute={handleToggleSaveRoute}
            onStartRouteRun={handleStartRouteRun}
            onSelectActivity={(act) => setInspectedActivity(act)}
            onReplayRoute={(r) => setReplayRoute(r)}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutScreen
            workouts={state.workouts}
            settings={state.settings}
            colors={colors}
            onCreateWorkout={handleCreateWorkout}
            onUpdateWorkout={handleUpdateWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onStartWorkout={handleStartWorkout}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileScreen
            profile={state.profile}
            settings={state.settings}
            activities={state.activities}
            colors={colors}
            onUpdateProfile={(nextProfile) => {
              setState((prev) => ({ ...prev, profile: nextProfile }));
              showToast('Profile details updated');
            }}
            onUpdateSettings={(nextSettings) =>
              setState((prev) => ({ ...prev, settings: nextSettings }))
            }
            onSelectActivity={(act) => setInspectedActivity(act)}
            onDeleteActivity={handleDeleteActivity}
            onResetAllData={handleResetAllData}
          />
        )}
      </View>

      {/* Floating Bottom Nav Dock */}
      {!liveSession && !inspectedActivity && (
        <FloatingNav activeTab={activeTab} colors={colors} onSelectTab={setActiveTab} />
      )}

      {/* Live Workout Tracker Modal */}
      {liveSession && (
        <LiveRunModal
          sport={liveSession.sport}
          title={liveSession.title}
          route={liveSession.route}
          workout={liveSession.workout}
          settings={state.settings}
          colors={colors}
          onClose={() => setLiveSession(null)}
          onFinishSave={handleFinishSession}
        />
      )}

      {/* Activity Details Modal */}
      {inspectedActivity && (
        <ActivityDetailModal
          activity={inspectedActivity}
          route={getRouteForActivity(inspectedActivity)}
          settings={state.settings}
          colors={colors}
          onClose={() => setInspectedActivity(null)}
          onRepeatRun={() => {
            const r = getRouteForActivity(inspectedActivity);
            setInspectedActivity(null);
            setLiveSession({
              sport: inspectedActivity.sport,
              title: inspectedActivity.title,
              route: r,
            });
          }}
        />
      )}

      {/* 3D Route Replay Modal */}
      {replayRoute && (
        <Replay3DModal
          route={replayRoute}
          activityTitle={replayRoute.name}
          durationSec={replayRoute.estMinutes * 60}
          settings={state.settings}
          colors={colors}
          onClose={() => setReplayRoute(null)}
        />
      )}

      {/* Toast Notification */}
      <Toast message={toastMessage} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
});
