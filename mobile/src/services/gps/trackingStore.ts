import { create } from 'zustand';

export type RecordingState = 'idle' | 'recording' | 'paused' | 'finishing';
export type GpsSignalLevel = 'searching' | 'poor' | 'good' | 'excellent' | 'disabled' | 'offline';

export interface BreadcrumbPoint {
  latitude: number;
  longitude: number;
  altitude: number | null;
  timestamp: number;
}

export interface TrackingState {
  recordingState: RecordingState;
  startTime: string | null;
  isRealGps: boolean;

  // Live Metrics
  distanceMeters: number;
  movingDurationSeconds: number;
  elapsedDurationSeconds: number;
  elevationGainMeters: number;
  elevationLossMeters: number;
  currentSpeedMps: number;
  avgSpeedMps: number;
  currentPaceSecKm: number | null;
  avgPaceSecKm: number | null;
  currentAltitude: number | null;

  // GPS Accuracy
  gpsAccuracy: number | null;
  gpsSignalLevel: GpsSignalLevel;
  latestCoordinates: { latitude: number; longitude: number } | null;

  // Breadcrumbs buffer
  breadcrumbs: BreadcrumbPoint[];

  // Store actions
  setRecordingState: (state: RecordingState) => void;
  setIsRealGps: (isReal: boolean) => void;
  updateMetrics: (partial: Partial<TrackingState>) => void;
  appendBreadcrumb: (point: BreadcrumbPoint) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  recordingState: 'idle' as RecordingState,
  startTime: null,
  isRealGps: false,

  distanceMeters: 0,
  movingDurationSeconds: 0,
  elapsedDurationSeconds: 0,
  elevationGainMeters: 0,
  elevationLossMeters: 0,
  currentSpeedMps: 0,
  avgSpeedMps: 0,
  currentPaceSecKm: null,
  avgPaceSecKm: null,
  currentAltitude: null,

  gpsAccuracy: null,
  gpsSignalLevel: 'searching' as GpsSignalLevel,
  latestCoordinates: null,

  breadcrumbs: [] as BreadcrumbPoint[],
};

export const useTrackingStore = create<TrackingState>((set) => ({
  ...INITIAL_STATE,

  setRecordingState: (recordingState) => set({ recordingState }),
  setIsRealGps: (isRealGps) => set({ isRealGps }),
  updateMetrics: (partial) => set((prev) => ({ ...prev, ...partial })),
  appendBreadcrumb: (point) =>
    set((prev) => ({
      breadcrumbs: [...prev.breadcrumbs.slice(-10000), point],
      latestCoordinates: { latitude: point.latitude, longitude: point.longitude },
      currentAltitude: point.altitude,
    })),
  reset: () => set(INITIAL_STATE),
}));
