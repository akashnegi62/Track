import { haversineDistance } from './geoMath';

export interface RawGpsPoint {
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  altitudeAccuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp: number; // UTC epoch ms
}

export interface FilteredGpsResult {
  accepted: boolean;
  rejectReason?: 'poor_accuracy' | 'unrealistic_jump' | 'out_of_order' | 'invalid_coordinate';
  point: RawGpsPoint;
  distanceDeltaMeters: number;
  elevationGainDeltaMeters: number;
  elevationLossDeltaMeters: number;
  isStationary: boolean;
  filteredSpeedMps: number;
}

export interface GpsFilterConfig {
  maxAccuracyMeters: number;
  stationarySpeedMps: number;
  minMovementDistanceMeters: number;
  elevationHysteresisMeters: number;
  elevationFilterAlpha: number;
}

const DEFAULT_CONFIG: GpsFilterConfig = {
  maxAccuracyMeters: 15.0,
  stationarySpeedMps: 0.45,
  minMovementDistanceMeters: 2.0,
  elevationHysteresisMeters: 1.5,
  elevationFilterAlpha: 0.25,
};

export class GpsFilter {
  private config: GpsFilterConfig;
  private lastAcceptedPoint: RawGpsPoint | null = null;
  private smoothedAltitude: number | null = null;
  private baselineAltitude: number | null = null;

  constructor(config: Partial<GpsFilterConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  public reset(): void {
    this.lastAcceptedPoint = null;
    this.smoothedAltitude = null;
    this.baselineAltitude = null;
  }

  public processPoint(point: RawGpsPoint): FilteredGpsResult {
    if (
      point.latitude < -90 ||
      point.latitude > 90 ||
      point.longitude < -180 ||
      point.longitude > 180 ||
      !Number.isFinite(point.latitude) ||
      !Number.isFinite(point.longitude)
    ) {
      return {
        accepted: false,
        rejectReason: 'invalid_coordinate',
        point,
        distanceDeltaMeters: 0,
        elevationGainDeltaMeters: 0,
        elevationLossDeltaMeters: 0,
        isStationary: true,
        filteredSpeedMps: 0,
      };
    }

    if (
      point.accuracy !== null &&
      point.accuracy !== undefined &&
      point.accuracy > this.config.maxAccuracyMeters
    ) {
      return {
        accepted: false,
        rejectReason: 'poor_accuracy',
        point,
        distanceDeltaMeters: 0,
        elevationGainDeltaMeters: 0,
        elevationLossDeltaMeters: 0,
        isStationary: true,
        filteredSpeedMps: 0,
      };
    }

    if (!this.lastAcceptedPoint) {
      this.lastAcceptedPoint = point;
      if (point.altitude !== null && point.altitude !== undefined) {
        this.smoothedAltitude = point.altitude;
        this.baselineAltitude = point.altitude;
      }
      return {
        accepted: true,
        point,
        distanceDeltaMeters: 0,
        elevationGainDeltaMeters: 0,
        elevationLossDeltaMeters: 0,
        isStationary: false,
        filteredSpeedMps: Math.max(0, point.speed || 0),
      };
    }

    const timeDeltaMs = point.timestamp - this.lastAcceptedPoint.timestamp;
    if (timeDeltaMs <= 0) {
      return {
        accepted: false,
        rejectReason: 'out_of_order',
        point,
        distanceDeltaMeters: 0,
        elevationGainDeltaMeters: 0,
        elevationLossDeltaMeters: 0,
        isStationary: true,
        filteredSpeedMps: 0,
      };
    }

    const timeDeltaSeconds = timeDeltaMs / 1000;
    const distanceMeters = haversineDistance(
      this.lastAcceptedPoint.latitude,
      this.lastAcceptedPoint.longitude,
      point.latitude,
      point.longitude
    );

    const calculatedSpeedMps = distanceMeters / timeDeltaSeconds;
    // Speed limit check: 35 m/s (~126 km/h) max realistic speed for running/cycling
    if (calculatedSpeedMps > 35.0) {
      return {
        accepted: false,
        rejectReason: 'unrealistic_jump',
        point,
        distanceDeltaMeters: 0,
        elevationGainDeltaMeters: 0,
        elevationLossDeltaMeters: 0,
        isStationary: true,
        filteredSpeedMps: 0,
      };
    }

    // Stationary drift & minor jump rejection (ignore moves < 2m)
    const isStationary =
      distanceMeters < this.config.minMovementDistanceMeters ||
      (point.speed !== null && point.speed !== undefined && point.speed < this.config.stationarySpeedMps && distanceMeters < 4.0);

    let distanceDelta = 0;
    let elevationGainDelta = 0;
    let elevationLossDelta = 0;

    if (!isStationary) {
      distanceDelta = distanceMeters;
      this.lastAcceptedPoint = point;

      // Altitude smoothing
      if (point.altitude !== null && point.altitude !== undefined) {
        if (this.smoothedAltitude === null) {
          this.smoothedAltitude = point.altitude;
          this.baselineAltitude = point.altitude;
        } else {
          this.smoothedAltitude =
            this.config.elevationFilterAlpha * point.altitude +
            (1 - this.config.elevationFilterAlpha) * this.smoothedAltitude;

          if (this.baselineAltitude !== null) {
            const altDelta = this.smoothedAltitude - this.baselineAltitude;
            if (Math.abs(altDelta) >= this.config.elevationHysteresisMeters) {
              if (altDelta > 0) {
                elevationGainDelta = altDelta;
              } else {
                elevationLossDelta = Math.abs(altDelta);
              }
              this.baselineAltitude = this.smoothedAltitude;
            }
          }
        }
      }
    }

    return {
      accepted: true,
      point,
      distanceDeltaMeters: distanceDelta,
      elevationGainDeltaMeters: elevationGainDelta,
      elevationLossDeltaMeters: elevationLossDelta,
      isStationary,
      filteredSpeedMps: isStationary ? 0 : Math.max(0, point.speed || calculatedSpeedMps),
    };
  }
}
