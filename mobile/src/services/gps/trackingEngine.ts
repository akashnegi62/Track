import * as Location from 'expo-location';
import { GpsFilter, RawGpsPoint } from './gpsFilter';
import { speedToPaceSecKm } from './geoMath';
import { useTrackingStore, GpsSignalLevel } from './trackingStore';

let activeGpsFilter = new GpsFilter();
let locationSubscription: Location.LocationSubscription | null = null;
let timerHandle: ReturnType<typeof setInterval> | null = null;

function evaluateSignalQuality(accuracy: number | null): GpsSignalLevel {
  if (accuracy === null || accuracy === undefined || accuracy <= 0) {
    return 'searching';
  }
  if (accuracy < 10) return 'excellent';
  if (accuracy <= 15) return 'good';
  return 'poor';
}

export class TrackingEngine {
  private handleLocationFix(loc: Location.LocationObject): void {
    const currentBefore = useTrackingStore.getState();
    if (currentBefore.recordingState !== 'recording') return;

    const raw: RawGpsPoint = {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      altitude: loc.coords.altitude,
      accuracy: loc.coords.accuracy,
      altitudeAccuracy: loc.coords.altitudeAccuracy,
      heading: loc.coords.heading,
      speed: loc.coords.speed,
      timestamp: loc.timestamp,
    };

    // Always keep latest coordinates & signal quality up-to-date so the map centers on user
    useTrackingStore.getState().updateMetrics({
      latestCoordinates: { latitude: raw.latitude, longitude: raw.longitude },
      gpsAccuracy: loc.coords.accuracy,
      gpsSignalLevel: evaluateSignalQuality(loc.coords.accuracy),
    });

    const result = activeGpsFilter.processPoint(raw);
    if (result.accepted) {
      const current = useTrackingStore.getState();
      if (current.recordingState !== 'recording') return;

      const newDistance = current.distanceMeters + result.distanceDeltaMeters;
      const newGain = current.elevationGainMeters + result.elevationGainDeltaMeters;
      const newLoss = current.elevationLossMeters + result.elevationLossDeltaMeters;
      const duration = current.movingDurationSeconds;
      const avgSpeed = duration > 0 ? newDistance / duration : 0;
      const instantPace = speedToPaceSecKm(result.filteredSpeedMps);
      const avgPace = speedToPaceSecKm(avgSpeed);

      useTrackingStore.getState().updateMetrics({
        distanceMeters: newDistance,
        elevationGainMeters: newGain,
        elevationLossMeters: newLoss,
        currentSpeedMps: result.filteredSpeedMps,
        avgSpeedMps: avgSpeed,
        currentPaceSecKm: instantPace,
        avgPaceSecKm: avgPace,
      });

      if (!result.isStationary || current.breadcrumbs.length === 0) {
        useTrackingStore.getState().appendBreadcrumb({
          latitude: raw.latitude,
          longitude: raw.longitude,
          altitude: raw.altitude,
          timestamp: raw.timestamp,
        });
      }
    }
  }

  public async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  }

  public async startTracking(enableRealGps: boolean = true): Promise<boolean> {
    const store = useTrackingStore.getState();
    activeGpsFilter.reset();

    store.reset();
    store.setRecordingState('recording');
    store.setIsRealGps(enableRealGps);
    store.updateMetrics({
      startTime: new Date().toISOString(),
      gpsSignalLevel: 'searching',
    });

    let hasGpsPermission = false;
    if (enableRealGps) {
      hasGpsPermission = await this.requestPermissions();
    }

    if (hasGpsPermission) {
      try {
        // Center quickly on last known position while waiting for fresh GPS fix
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown && useTrackingStore.getState().recordingState === 'recording') {
          useTrackingStore.getState().updateMetrics({
            latestCoordinates: {
              latitude: lastKnown.coords.latitude,
              longitude: lastKnown.coords.longitude,
            },
          });
        }
      } catch {
        // Ignore last known lookup failure
      }

      // Immediately acquire starting GPS position & record first breadcrumb
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      })
        .then((loc) => {
          this.handleLocationFix(loc);
        })
        .catch(() => {
          // watchPositionAsync will continue acquiring fix
        });

      try {
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 1000,
            distanceInterval: 1,
          },
          (loc) => {
            this.handleLocationFix(loc);
          }
        );
      } catch (err) {
        console.warn('GPS location tracking error:', err);
      }
    } else {
      useTrackingStore.getState().updateMetrics({
        gpsSignalLevel: 'offline',
      });
    }

    // Secondary timer for seconds duration
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      const state = useTrackingStore.getState();
      if (state.recordingState === 'recording') {
        state.updateMetrics({
          movingDurationSeconds: state.movingDurationSeconds + 1,
          elapsedDurationSeconds: state.elapsedDurationSeconds + 1,
        });
      }
    }, 1000);

    return true;
  }

  public pauseTracking(): void {
    useTrackingStore.getState().setRecordingState('paused');
  }

  public resumeTracking(): void {
    useTrackingStore.getState().setRecordingState('recording');
    if (useTrackingStore.getState().isRealGps) {
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      })
        .then((loc) => {
          this.handleLocationFix(loc);
        })
        .catch(() => {});
    }
  }

  public stopTracking(): void {
    if (locationSubscription) {
      locationSubscription.remove();
      locationSubscription = null;
    }
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
    useTrackingStore.getState().setRecordingState('idle');
  }
}

export const trackingEngine = new TrackingEngine();
