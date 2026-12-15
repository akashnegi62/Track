import { RoutePoint } from '../../types';
import { haversineDistance } from '../gps/geoMath';

export interface ProcessedReplayPoint {
  index: number;
  x: number;
  y: number;
  longitude: number;
  latitude: number;
  altitude: number;
  speedKmh: number;
  cumulativeDistanceKm: number;
  cumulativeElevationGainM: number;
  elapsedSeconds: number;
}

export interface ReplayDataset {
  points: ProcessedReplayPoint[];
  coordinates: [number, number][]; // [lng, lat][]
  totalDistanceKm: number;
  totalElevationGainM: number;
  totalDurationSeconds: number;
  minAltitude: number;
  maxAltitude: number;
  elevationProfile: Array<{ distanceKm: number; altitude: number }>;
}

export interface InterpolatedReplayState {
  progress: number; // 0 to 1
  x: number;
  y: number;
  longitude: number;
  latitude: number;
  heading: number;
  altitude: number;
  cumulativeDistanceKm: number;
  cumulativeElevationGainM: number;
  elapsedSeconds: number;
  currentSpeedKmh: number;
  activePoints: RoutePoint[];
  traveledCoordinates: [number, number][];
  remainingCoordinates: [number, number][];
  currentPointIndex: number;
}

const DEFAULT_CENTER: [number, number] = [77.4478, 28.6914];

function convertPointsToGeoCoordinates(
  points: RoutePoint[],
  center: [number, number] = DEFAULT_CENTER
): [number, number][] {
  if (!points || points.length === 0) return [];
  const scale = 0.00032;
  const avgX = points.reduce((s, p) => s + p.x, 0) / points.length;
  const avgY = points.reduce((s, p) => s + p.y, 0) / points.length;

  return points.map((p) => [
    Number((center[0] + (p.x - avgX) * scale).toFixed(6)),
    Number((center[1] - (p.y - avgY) * scale).toFixed(6)),
  ]);
}

function computeBearingDeg(from: [number, number], to: [number, number]): number {
  const [lng1, lat1] = from;
  const [lng2, lat2] = to;
  if (lng1 === lng2 && lat1 === lat2) return 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const dLon = toRad(lng2 - lng1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Prepares an interactive timeline replay dataset from recorded GPS geo coordinates
 * (when available) or normalized 2D route points.
 */
export function prepareReplayDataset(
  routePoints: RoutePoint[],
  totalDistKm: number = 5.0,
  totalElevationM: number = 45,
  durationSec: number = 1800,
  geoCoordinates?: [number, number][]
): ReplayDataset {
  const hasRealGeo = Boolean(geoCoordinates && geoCoordinates.length > 0);
  const resolvedGeo: [number, number][] = hasRealGeo
    ? geoCoordinates!
    : convertPointsToGeoCoordinates(routePoints);

  if (resolvedGeo.length === 0) {
    return {
      points: [],
      coordinates: [],
      totalDistanceKm: 0,
      totalElevationGainM: 0,
      totalDurationSeconds: 0,
      minAltitude: 0,
      maxAltitude: 0,
      elevationProfile: [],
    };
  }

  const count = resolvedGeo.length;

  // Compute cumulative Haversine distances along the path so interpolation follows real progress
  const segmentCumMeters: number[] = [0];
  let totalRawMeters = 0;
  for (let i = 1; i < count; i++) {
    const prev = resolvedGeo[i - 1]!;
    const curr = resolvedGeo[i]!;
    const segM = haversineDistance(prev[1], prev[0], curr[1], curr[0]);
    totalRawMeters += segM;
    segmentCumMeters.push(totalRawMeters);
  }

  const effectiveTotalDistKm =
    totalDistKm > 0 ? totalDistKm : Number((totalRawMeters / 1000).toFixed(2));
  const effectiveDurationSec = Math.max(1, durationSec);
  const avgSpeedKmh =
    effectiveDurationSec > 0 ? effectiveTotalDistKm / (effectiveDurationSec / 3600) : 10.5;

  const processedPoints: ProcessedReplayPoint[] = [];
  const elevationProfile: Array<{ distanceKm: number; altitude: number }> = [];

  let minAlt = Infinity;
  let maxAlt = -Infinity;

  for (let i = 0; i < count; i++) {
    const [lng, lat] = resolvedGeo[i]!;
    const normPt = routePoints[i] ?? { x: 50, y: 50 };
    const frac =
      totalRawMeters > 0
        ? (segmentCumMeters[i] ?? 0) / totalRawMeters
        : count > 1
          ? i / (count - 1)
          : 0;

    const dist = frac * effectiveTotalDistKm;
    const elevScale = Math.max(8, totalElevationM);
    const alt = Math.round(
      40 +
        Math.sin(frac * Math.PI * 2) * (elevScale * 0.4) +
        Math.cos(frac * Math.PI * 4) * (elevScale * 0.2)
    );

    if (alt < minAlt) minAlt = alt;
    if (alt > maxAlt) maxAlt = alt;

    const baseSpeed = avgSpeedKmh > 0.5 ? avgSpeedKmh : 10.5;
    const speed = Math.max(1.0, baseSpeed + Math.sin(frac * 6) * (baseSpeed * 0.14));
    const elapsed = Math.round(frac * effectiveDurationSec);

    processedPoints.push({
      index: i,
      x: normPt.x,
      y: normPt.y,
      longitude: lng,
      latitude: lat,
      altitude: alt,
      speedKmh: Number(speed.toFixed(1)),
      cumulativeDistanceKm: Number(dist.toFixed(2)),
      cumulativeElevationGainM: Math.round(frac * totalElevationM),
      elapsedSeconds: elapsed,
    });

    elevationProfile.push({
      distanceKm: dist,
      altitude: alt,
    });
  }

  return {
    points: processedPoints,
    coordinates: resolvedGeo,
    totalDistanceKm: effectiveTotalDistKm,
    totalElevationGainM: totalElevationM,
    totalDurationSeconds: effectiveDurationSec,
    minAltitude: minAlt === Infinity ? 0 : minAlt,
    maxAltitude: maxAlt === -Infinity ? 50 : maxAlt,
    elevationProfile,
  };
}

/**
 * Smoothly interpolates marker position, dual-tone path split, heading, and telemetry at progress (0..1).
 */
export function interpolateReplayPoint(
  dataset: ReplayDataset,
  progress: number
): InterpolatedReplayState {
  const p = Math.max(0, Math.min(1, progress));
  const pts = dataset.points;

  if (pts.length === 0) {
    return {
      progress: p,
      x: 50,
      y: 50,
      longitude: DEFAULT_CENTER[0],
      latitude: DEFAULT_CENTER[1],
      heading: 0,
      altitude: 0,
      cumulativeDistanceKm: 0,
      cumulativeElevationGainM: 0,
      elapsedSeconds: 0,
      currentSpeedKmh: 0,
      activePoints: [],
      traveledCoordinates: [],
      remainingCoordinates: [],
      currentPointIndex: 0,
    };
  }

  if (pts.length === 1 || p === 0) {
    const first = pts[0]!;
    const second = pts[1] ?? first;
    const heading = computeBearingDeg(
      [first.longitude, first.latitude],
      [second.longitude, second.latitude]
    );
    return {
      progress: 0,
      x: first.x,
      y: first.y,
      longitude: first.longitude,
      latitude: first.latitude,
      heading,
      altitude: first.altitude,
      cumulativeDistanceKm: 0,
      cumulativeElevationGainM: 0,
      elapsedSeconds: 0,
      currentSpeedKmh: p === 0 ? 0 : first.speedKmh,
      activePoints: [{ x: first.x, y: first.y }],
      traveledCoordinates: [[first.longitude, first.latitude]],
      remainingCoordinates: dataset.coordinates,
      currentPointIndex: 0,
    };
  }

  const targetElapsed = p * dataset.totalDurationSeconds;
  // Find bracket using cumulative distance / elapsed progression for constant-speed smoothness
  let floorIdx = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const frac = i / (pts.length - 1);
    const nextFrac = (i + 1) / (pts.length - 1);
    if (p >= frac && p <= nextFrac) {
      floorIdx = i;
      break;
    }
    if (p > nextFrac) floorIdx = i + 1;
  }

  // Prefer distance-weighted bracket when totalDistanceKm > 0 for real GPS paths
  if (dataset.totalDistanceKm > 0) {
    const targetDist = p * dataset.totalDistanceKm;
    floorIdx = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      if (pts[i + 1]!.cumulativeDistanceKm >= targetDist) {
        floorIdx = i;
        break;
      }
      floorIdx = i;
    }
  }

  const ceilIdx = Math.min(pts.length - 1, floorIdx + 1);
  const p1 = pts[floorIdx]!;
  const p2 = pts[ceilIdx]!;

  let t = 0;
  if (floorIdx !== ceilIdx) {
    const distSpan = p2.cumulativeDistanceKm - p1.cumulativeDistanceKm;
    if (dataset.totalDistanceKm > 0 && distSpan > 0) {
      t = Math.max(0, Math.min(1, (p * dataset.totalDistanceKm - p1.cumulativeDistanceKm) / distSpan));
    } else {
      const rawIndex = p * (pts.length - 1);
      t = Math.max(0, Math.min(1, rawIndex - floorIdx));
    }
  }

  const x = p1.x + (p2.x - p1.x) * t;
  const y = p1.y + (p2.y - p1.y) * t;
  const longitude = p1.longitude + (p2.longitude - p1.longitude) * t;
  const latitude = p1.latitude + (p2.latitude - p1.latitude) * t;
  const heading = computeBearingDeg(
    [p1.longitude, p1.latitude],
    [p2.longitude, p2.latitude]
  );

  const altitude = Math.round(p1.altitude + (p2.altitude - p1.altitude) * t);
  const distance = Number((p * dataset.totalDistanceKm).toFixed(2));
  const elevation = Math.round(p * dataset.totalElevationGainM);
  const elapsed = Math.round(targetElapsed);
  const speed = Number((p1.speedKmh + (p2.speedKmh - p1.speedKmh) * t).toFixed(1));

  const activePoints: RoutePoint[] = pts.slice(0, floorIdx + 1).map((pt) => ({ x: pt.x, y: pt.y }));
  activePoints.push({ x, y });

  const currentCoord: [number, number] = [longitude, latitude];
  const traveledCoordinates: [number, number][] = pts
    .slice(0, floorIdx + 1)
    .map((pt) => [pt.longitude, pt.latitude] as [number, number]);
  traveledCoordinates.push(currentCoord);

  const remainingCoordinates: [number, number][] =
    p >= 1
      ? []
      : [
          currentCoord,
          ...pts.slice(ceilIdx).map((pt) => [pt.longitude, pt.latitude] as [number, number]),
        ];

  return {
    progress: p,
    x,
    y,
    longitude,
    latitude,
    heading,
    altitude,
    cumulativeDistanceKm: distance,
    cumulativeElevationGainM: elevation,
    elapsedSeconds: elapsed,
    currentSpeedKmh: speed,
    activePoints,
    traveledCoordinates,
    remainingCoordinates,
    currentPointIndex: floorIdx,
  };
}
