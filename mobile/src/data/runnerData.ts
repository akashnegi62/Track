import {
  AchievementItem,
  ActivityRecord,
  AppSettings,
  NotificationItem,
  RunnerRoute,
  UserProfile,
  WorkoutPlan,
} from '../types';

export const ATHLETE_AVATAR = require('../../assets/images/athlete_avatar_1795780081823.jpg');
export const HERO_BANNER_IMAGE = require('../../assets/images/hero_runner_banner_1795780083176.jpg');

export const INITIAL_PROFILE: UserProfile = {
  name: 'Helen Khvan',
  tier: 'Premium Athlete',
  location: 'San Francisco, CA',
  bio: 'Training for a sub-44 min 10K with structured tempo blocks and dawn waterfront miles.',
  weeklyGoalKm: 42,
  restingBpm: 51,
  strideLengthCm: 118,
  avatarUrl: ATHLETE_AVATAR,
};

export const INITIAL_SETTINGS: AppSettings = {
  theme: 'dark',
  unit: 'km',
  audioPaceCues: true,
  autoPause: true,
  hrZoneAlerts: true,
  highContrastMap: false,
};

export const INITIAL_ROUTES: RunnerRoute[] = [
  {
    id: 'route-evening-loop',
    name: 'Sanjay Nagar Main Road-Ashoka Loop',
    location: 'Sanjay Nagar · From your location',
    surface: 'Road',
    distanceKm: 6.3,
    estMinutes: 45,
    elevationGainM: 12.8,
    avgPaceSecPerKm: 428,
    calories: 386,
    avgBpm: 134,
    lastRunLabel: 'Recent Run · Made for you',
    saved: true,
    description: 'Looping along Sanjay Nagar Main Road, Ashoka Enclave, and Sector 23 avenues.',
    points: [
      { x: 37, y: 31 },
      { x: 28, y: 35 },
      { x: 24, y: 40 },
      { x: 18, y: 41 },
      { x: 12, y: 46 },
      { x: 10, y: 55 },
      { x: 13, y: 61 },
      { x: 26, y: 60 },
      { x: 38, y: 58 },
      { x: 38, y: 52 },
      { x: 34, y: 47 },
      { x: 40, y: 41 },
      { x: 37, y: 31 },
    ],
  },
  {
    id: 'route-crissy-track',
    name: 'Gulmohar Garden Phase-2 Park Loop',
    location: 'Sanjay Nagar Sector 23 · Park Perimeter',
    surface: 'Track',
    distanceKm: 4.8,
    estMinutes: 28,
    elevationGainM: 8.4,
    avgPaceSecPerKm: 350,
    calories: 298,
    avgBpm: 142,
    lastRunLabel: 'Recent Run · 2 days ago',
    saved: true,
    description: 'Smooth greenway circuit bordering Gulmohar Garden Phase-2 Park.',
    points: [
      { x: 18, y: 24 },
      { x: 42, y: 24 },
      { x: 48, y: 36 },
      { x: 34, y: 44 },
      { x: 16, y: 39 },
      { x: 18, y: 24 },
    ],
  },
  {
    id: 'route-lands-end',
    name: 'Chiranjiv Vihar Central Park Run',
    location: 'Chiranjiv Vihar · Hapur Road',
    surface: 'Trail',
    distanceKm: 7.4,
    estMinutes: 48,
    elevationGainM: 19.2,
    avgPaceSecPerKm: 389,
    calories: 468,
    avgBpm: 151,
    lastRunLabel: 'Recent Run · Nov 22',
    saved: false,
    description: 'Tree-lined path linking Sector 23 connector roads to Chiranjiv Vihar Central Park.',
    points: [
      { x: 44, y: 41 },
      { x: 64, y: 36 },
      { x: 82, y: 44 },
      { x: 86, y: 60 },
      { x: 62, y: 62 },
      { x: 46, y: 54 },
      { x: 44, y: 41 },
    ],
  },
  {
    id: 'route-downtown-grid',
    name: 'Hapur Road & Sector 23 Tempo',
    location: 'Sanjay Nagar · Main Connector',
    surface: 'Road',
    distanceKm: 5.6,
    estMinutes: 34,
    elevationGainM: 11.0,
    avgPaceSecPerKm: 364,
    calories: 352,
    avgBpm: 146,
    lastRunLabel: 'Recent Run · Nov 19',
    saved: false,
    description: 'Fast out-and-back straightaway along Hapur Road and Sector 23 inner blocks.',
    points: [
      { x: 28, y: 53 },
      { x: 54, y: 52 },
      { x: 78, y: 54 },
      { x: 84, y: 68 },
      { x: 52, y: 71 },
      { x: 28, y: 65 },
      { x: 28, y: 53 },
    ],
  },
];

export const INITIAL_ACTIVITIES: ActivityRecord[] = [
  {
    id: 'act-1',
    title: 'Sanjay Nagar Evening Run',
    sport: 'Run',
    dateISO: '2026-11-26T19:49:00',
    dateLabel: 'Thu · 7:49 PM',
    distanceKm: 6.3,
    durationSec: 2700,
    calories: 386,
    avgBpm: 134,
    elevationGainM: 13,
    routeId: 'route-evening-loop',
    notes: 'Steady loop along Sanjay Nagar Main Road and Ashoka Enclave.',
    splits: ['6:52', '6:48', '6:44', '6:40', '6:35', '6:28'],
  },
  {
    id: 'act-2',
    title: 'Crissy Speed Intervals',
    sport: 'Run',
    dateISO: '2026-11-25T06:40:00',
    dateLabel: 'Wed · 6:40 AM',
    distanceKm: 8.4,
    durationSec: 2587,
    calories: 540,
    avgBpm: 154,
    elevationGainM: 22,
    routeId: 'route-crissy-track',
    notes: '6 x 800m repeats at 4:45/km effort with 90s jog recoveries.',
    splits: ['5:24', '4:56', '5:18', '4:51', '5:15', '4:48', '5:12', '5:02'],
  },
  {
    id: 'act-3',
    title: 'Bayshore Recovery Ride',
    sport: 'Ride',
    dateISO: '2026-11-24T17:15:00',
    dateLabel: 'Tue · 5:15 PM',
    distanceKm: 18.5,
    durationSec: 2640,
    calories: 465,
    avgBpm: 126,
    elevationGainM: 94,
    routeId: 'route-downtown-grid',
    notes: 'Active flush spin in zone 2.',
  },
  {
    id: 'act-4',
    title: 'Morning Tempo 10K',
    sport: 'Run',
    dateISO: '2026-11-23T07:10:00',
    dateLabel: 'Mon · 7:10 AM',
    distanceKm: 10.0,
    durationSec: 3120,
    calories: 652,
    avgBpm: 158,
    elevationGainM: 68,
    routeId: 'route-downtown-grid',
    notes: 'Controlled negative split over the final 3 km.',
    splits: ['5:22', '5:19', '5:15', '5:14', '5:10', '5:08', '5:04', '5:01', '4:57', '4:50'],
  },
  {
    id: 'act-5',
    title: 'Lands End Ridge Trail',
    sport: 'Trail Run',
    dateISO: '2026-11-21T08:05:00',
    dateLabel: 'Sat · 8:05 AM',
    distanceKm: 10.6,
    durationSec: 3840,
    calories: 718,
    avgBpm: 161,
    elevationGainM: 285,
    routeId: 'route-lands-end',
    notes: 'Strong climbs up Sutro steps.',
  },
  {
    id: 'act-6',
    title: 'Sunset Park Walk',
    sport: 'Walk',
    dateISO: '2026-11-22T18:20:00',
    dateLabel: 'Sun · 6:20 PM',
    distanceKm: 4.1,
    durationSec: 2580,
    calories: 210,
    avgBpm: 102,
    elevationGainM: 42,
    routeId: 'route-evening-loop',
  },
];

export const INITIAL_WORKOUTS: WorkoutPlan[] = [
  {
    id: 'w-10k-training',
    title: '10K Training',
    description: 'Follow a structured pace and distance block to prepare for a fast 10K.',
    sport: 'Run',
    level: 'Hard',
    durationMin: 60,
    targetType: 'Distance',
    targetValue: '10.0 km',
    warmupCooldown: true,
  },
  {
    id: 'w-hiit-running',
    title: 'HIIT Running',
    description: 'Keep your heart rate in the optimal anaerobic zone with crisp 90s bursts.',
    sport: 'Run',
    level: 'Easy',
    durationMin: 45,
    targetType: 'Intervals',
    targetValue: '8 x 90s',
    warmupCooldown: true,
  },
  {
    id: 'w-tempo-ride',
    title: 'Cadence Tempo Ride',
    description: 'Hold 90 RPM aerobic cadence to build leg turnover without joint impact.',
    sport: 'Ride',
    level: 'Moderate',
    durationMin: 45,
    targetType: 'Duration',
    targetValue: '45 min',
    warmupCooldown: true,
  },
  {
    id: 'w-power-walk',
    title: 'Incline Recovery Walk',
    description: 'Steady low-impact zone 2 stride session for active recovery days.',
    sport: 'Walk',
    level: 'Easy',
    durationMin: 35,
    targetType: 'Duration',
    targetValue: '35 min',
    warmupCooldown: false,
  },
  {
    id: 'w-trail-climb',
    title: 'Ridge Climb Endurance',
    description: 'Sustained uphill power-hiking and rolling ridge descents.',
    sport: 'Trail Run',
    level: 'Hard',
    durationMin: 75,
    targetType: 'Distance',
    targetValue: '12.0 km',
    warmupCooldown: true,
  },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'ach-1',
    title: 'Sub-5:00 Split',
    detail: 'Closed final kilometer at 4:50/km during Morning Tempo 10K.',
    earnedDate: 'Nov 23',
    unlocked: true,
  },
  {
    id: 'ach-2',
    title: '7-Day Movement Streak',
    detail: 'Completed at least 30 active minutes every day for a full week.',
    earnedDate: 'Nov 26',
    unlocked: true,
  },
  {
    id: 'ach-3',
    title: '500m Vertical Climb',
    detail: 'Accumulated 500m elevation gain across November trail sessions.',
    earnedDate: 'In Progress · 443m',
    unlocked: false,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'Weekly Goal at 76%',
    body: 'You are 10.1 km away from your 42 km weekly running target.',
    timeLabel: '2h ago',
    read: false,
  },
  {
    id: 'n-2',
    title: 'New Personal Split',
    body: '4:50/km final split logged on SoMa Tempo Grid.',
    timeLabel: '2d ago',
    read: false,
  },
  {
    id: 'n-3',
    title: 'Recovery Window Ready',
    body: 'Resting HR is 51 bpm — primed for threshold intervals today.',
    timeLabel: '3d ago',
    read: true,
  },
];

export function formatDistance(km: number, unit: 'km' | 'mi', decimals = 1): string {
  const val = unit === 'mi' ? km * 0.621371 : km;
  return val.toFixed(decimals);
}

export function formatDurationCompact(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimerMMSS(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatPace(secPerKm: number, unit: 'km' | 'mi'): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return '0:00';
  const adjusted = unit === 'mi' ? Math.round(secPerKm / 0.621371) : Math.round(secPerKm);
  const mins = Math.floor(adjusted / 60);
  const secs = adjusted % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
