export type TabId = 'home' | 'maps' | 'workout' | 'profile';

export type SportType =
  | 'Run'
  | 'Ride'
  | 'Walk'
  | 'Trail Run'
  | 'HIIT Sprint'
  | 'Treadmill'
  | 'Rowing'
  | 'Hiking';

export type RouteSurface = 'Road' | 'Track' | 'Trail' | 'Waterfront';

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Hard';

export interface RoutePoint {
  x: number; // 0-100 SVG coordinate
  y: number; // 0-100 SVG coordinate
}

export interface RunnerRoute {
  id: string;
  name: string;
  location: string;
  surface: RouteSurface;
  distanceKm: number;
  estMinutes: number;
  elevationGainM: number;
  avgPaceSecPerKm: number;
  calories: number;
  avgBpm: number;
  lastRunLabel: string;
  saved: boolean;
  points: RoutePoint[];
  description: string;
}

export interface ActivityRecord {
  id: string;
  title: string;
  sport: SportType;
  dateISO: string;
  dateLabel: string;
  distanceKm: number;
  durationSec: number;
  calories: number;
  avgBpm: number;
  elevationGainM: number;
  routeId?: string;
  coordinates?: [number, number][];
  notes?: string;
  splits?: string[];
}

export interface WorkoutPlan {
  id: string;
  title: string;
  description: string;
  sport: SportType;
  level: DifficultyLevel;
  durationMin: number;
  targetType: 'Distance' | 'Duration' | 'Intervals';
  targetValue: string;
  warmupCooldown: boolean;
  isCustom?: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  detail: string;
  earnedDate: string;
  unlocked: boolean;
}

export interface UserProfile {
  name: string;
  tier: string;
  location: string;
  bio: string;
  weeklyGoalKm: number;
  restingBpm: number;
  strideLengthCm: number;
  avatarUrl: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  unit: 'km' | 'mi';
  audioPaceCues: boolean;
  autoPause: boolean;
  hrZoneAlerts: boolean;
  highContrastMap: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read?: boolean;
}
