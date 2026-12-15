const EARTH_RADIUS_METERS = 6371000;

/**
 * Calculates the great-circle distance between two geographic coordinates
 * using the Haversine formula.
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (lat1 === lat2 && lon1 === lon2) {
    return 0;
  }

  const toRad = (angle: number) => (angle * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const radLat1 = toRad(lat1);
  const radLat2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(radLat1) * Math.cos(radLat2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates speed in meters per second given distance in meters and time delta in seconds.
 */
export function calculateSpeed(
  distanceMeters: number,
  timeDeltaSeconds: number
): number {
  if (timeDeltaSeconds <= 0) return 0;
  return distanceMeters / timeDeltaSeconds;
}

/**
 * Converts speed in meters per second to pace in seconds per kilometer.
 * Returns null if speed is essentially zero (< 0.1 m/s).
 */
export function speedToPaceSecKm(speedMps: number): number | null {
  if (speedMps < 0.1) return null;
  return 1000 / speedMps;
}

/**
 * Formats pace (seconds per km) into MM:SS format.
 */
export function formatPace(
  secondsPerKm: number | null,
  unitSystem: 'km' | 'mi' | 'metric' | 'imperial' = 'km'
): string {
  if (!secondsPerKm || !Number.isFinite(secondsPerKm) || secondsPerKm <= 0 || secondsPerKm > 3600) {
    return '--:--';
  }

  const isImperial = unitSystem === 'mi' || unitSystem === 'imperial';
  const adjustedSec = isImperial ? secondsPerKm * 1.60934 : secondsPerKm;

  const mins = Math.floor(adjustedSec / 60);
  const secs = Math.floor(adjustedSec % 60);

  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Formats a duration in seconds into HH:MM:SS (or MM:SS if under 1 hour).
 */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Formats distance in meters to display value with units.
 */
export function formatDistanceValue(
  distanceMeters: number,
  unitSystem: 'km' | 'mi' | 'metric' | 'imperial' = 'km'
): { value: string; unit: string } {
  const isImperial = unitSystem === 'mi' || unitSystem === 'imperial';
  if (isImperial) {
    const miles = distanceMeters / 1609.344;
    return {
      value: miles.toFixed(2),
      unit: 'mi',
    };
  }
  const km = distanceMeters / 1000;
  return {
    value: km.toFixed(2),
    unit: 'km',
  };
}

/**
 * Formats elevation in meters to display value with units.
 */
export function formatElevationValue(
  elevationMeters: number,
  unitSystem: 'km' | 'mi' | 'metric' | 'imperial' = 'km'
): { value: string; unit: string } {
  const isImperial = unitSystem === 'mi' || unitSystem === 'imperial';
  if (isImperial) {
    const feet = Math.round(elevationMeters * 3.28084);
    return {
      value: feet.toLocaleString(),
      unit: 'ft',
    };
  }
  return {
    value: Math.round(elevationMeters).toLocaleString(),
    unit: 'm',
  };
}

/**
 * Formats speed in meters per second to km/h or mph.
 */
export function formatSpeedValue(
  speedMps: number,
  unitSystem: 'km' | 'mi' | 'metric' | 'imperial' = 'km'
): { value: string; unit: string } {
  const isImperial = unitSystem === 'mi' || unitSystem === 'imperial';
  if (isImperial) {
    const mph = speedMps * 2.23694;
    return {
      value: mph.toFixed(1),
      unit: 'mph',
    };
  }
  const kmh = speedMps * 3.6;
  return {
    value: kmh.toFixed(1),
    unit: 'km/h',
  };
}
