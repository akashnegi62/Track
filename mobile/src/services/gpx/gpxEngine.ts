import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { z } from 'zod';
import { haversineDistance } from '../gps/geoMath';
import { ActivityRecord, RunnerRoute, RoutePoint } from '../../types';

export interface GpxPoint {
  latitude: number;
  longitude: number;
  altitude: number;
  timestamp?: string;
  speed?: number;
  heartRate?: number;
}

export interface GpxParsedRoute {
  name: string;
  distanceKm: number;
  elevationGainM: number;
  elevationLossM: number;
  durationSec: number;
  points: GpxPoint[];
  normalizedPoints: RoutePoint[];
}

export const GpxRouteSchema = z.object({
  name: z.string().min(1),
  distanceKm: z.number().nonnegative(),
  elevationGainM: z.number().nonnegative(),
  elevationLossM: z.number().nonnegative(),
  durationSec: z.number().int().nonnegative(),
});

/**
 * Parses a standard GPX 1.0 or 1.1 XML string into a structured route with coordinates & telemetry.
 */
export function parseGpxXml(xmlString: string): GpxParsedRoute {
  if (!xmlString || typeof xmlString !== 'string') {
    throw new Error('Empty or invalid GPX file content');
  }

  // Extract Route Name
  const nameMatch = xmlString.match(/<name>(.*?)<\/name>/i);
  const routeName = nameMatch && nameMatch[1] ? nameMatch[1].trim() : 'Imported GPX Route';

  // Extract <trkpt> or <wpt> or <rtept>
  const trkptRegex = /<trkpt\s+lat="([^"]+)"\s+lon="([^"]+)"[^>]*>([\s\S]*?)<\/trkpt>/gi;
  const parsedPoints: GpxPoint[] = [];

  let match: RegExpExecArray | null;
  while ((match = trkptRegex.exec(xmlString)) !== null) {
    const lat = parseFloat(match[1] || '0');
    const lon = parseFloat(match[2] || '0');
    const inner = match[3] || '';

    // Extract elevation <ele>
    const eleMatch = inner.match(/<ele>(.*?)<\/ele>/i);
    const altitude = eleMatch ? parseFloat(eleMatch[1] || '0') : 0;

    // Extract time <time>
    const timeMatch = inner.match(/<time>(.*?)<\/time>/i);
    const timestamp = timeMatch ? timeMatch[1]?.trim() : undefined;

    // Extract heart rate <gpxtpx:hr> or <hr>
    const hrMatch = inner.match(/<(?:gpxtpx:)?hr>(.*?)<\/(?:gpxtpx:)?hr>/i);
    const heartRate = hrMatch ? parseInt(hrMatch[1] || '0', 10) : undefined;

    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      parsedPoints.push({
        latitude: lat,
        longitude: lon,
        altitude: Number.isFinite(altitude) ? altitude : 0,
        timestamp,
        heartRate,
      });
    }
  }

  if (parsedPoints.length < 2) {
    throw new Error('GPX file does not contain enough track points (minimum 2 points required).');
  }

  // Calculate Distance, Elevation Gain/Loss, Duration
  let totalDistanceMeters = 0;
  let elevationGain = 0;
  let elevationLoss = 0;

  for (let i = 1; i < parsedPoints.length; i++) {
    const prev = parsedPoints[i - 1]!;
    const curr = parsedPoints[i]!;

    const d = haversineDistance(prev.latitude, prev.longitude, curr.latitude, curr.longitude);
    totalDistanceMeters += d;

    const altDelta = curr.altitude - prev.altitude;
    if (altDelta > 1.0) elevationGain += altDelta;
    else if (altDelta < -1.0) elevationLoss += Math.abs(altDelta);
  }

  // Calculate Duration
  let durationSec = 0;
  const firstPoint = parsedPoints[0];
  const lastPoint = parsedPoints[parsedPoints.length - 1];
  const firstTime = firstPoint?.timestamp ? new Date(firstPoint.timestamp).getTime() : 0;
  const lastTime = lastPoint?.timestamp ? new Date(lastPoint.timestamp).getTime() : 0;

  if (firstTime > 0 && lastTime > firstTime) {
    durationSec = Math.round((lastTime - firstTime) / 1000);
  } else {
    // Estimate ~ 5:30 / km average pace
    durationSec = Math.round((totalDistanceMeters / 1000) * 330);
  }

  // Normalize coordinates into 0-100 SVG space for RouteMapCanvas
  let minLat = Infinity,
    maxLat = -Infinity,
    minLng = Infinity,
    maxLng = -Infinity;

  for (const pt of parsedPoints) {
    if (pt.latitude < minLat) minLat = pt.latitude;
    if (pt.latitude > maxLat) maxLat = pt.latitude;
    if (pt.longitude < minLng) minLng = pt.longitude;
    if (pt.longitude > maxLng) maxLng = pt.longitude;
  }

  const spanLat = Math.max(0.0001, maxLat - minLat);
  const spanLng = Math.max(0.0001, maxLng - minLng);

  // Sample to max 60 points for responsive rendering
  const step = Math.max(1, Math.floor(parsedPoints.length / 60));
  const sampled = parsedPoints.filter((_, idx) => idx % step === 0 || idx === parsedPoints.length - 1);

  const normalizedPoints: RoutePoint[] = sampled.map((pt) => ({
    x: Math.round(15 + ((pt.longitude - minLng) / spanLng) * 70),
    y: Math.round(85 - ((pt.latitude - minLat) / spanLat) * 70), // Invert Y
  }));

  const distanceKm = Number((totalDistanceMeters / 1000).toFixed(2));

  return {
    name: routeName,
    distanceKm,
    elevationGainM: Math.round(elevationGain),
    elevationLossM: Math.round(elevationLoss),
    durationSec,
    points: parsedPoints,
    normalizedPoints,
  };
}

/**
 * Serializes an activity into standard GPX 1.1 format XML.
 */
export function exportActivityToGpx(activity: ActivityRecord, route?: RunnerRoute): string {
  const nowIso = new Date().toISOString();
  const startTime = activity.dateISO || nowIso;
  const cleanTitle = activity.title.replace(/[<>&'"]/g, '');

  let trkpts = '';
  if (route && route.points && route.points.length > 0) {
    // Generate synthetic realistic GPS points based on route points
    const baseLat = 37.7749;
    const baseLng = -122.4194;
    const timeStep = activity.durationSec > 0 ? activity.durationSec / route.points.length : 15;

    trkpts = route.points
      .map((p, idx) => {
        const ptTime = new Date(new Date(startTime).getTime() + idx * timeStep * 1000).toISOString();
        const lat = (baseLat + (p.y - 50) * 0.0008).toFixed(6);
        const lon = (baseLng + (p.x - 50) * 0.0008).toFixed(6);
        const ele = (40 + Math.sin(idx * 0.5) * (activity.elevationGainM || 20)).toFixed(1);
        return `      <trkpt lat="${lat}" lon="${lon}">
        <ele>${ele}</ele>
        <time>${ptTime}</time>
      </trkpt>`;
      })
      .join('\n');
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Track" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${cleanTitle}</name>
    <time>${startTime}</time>
    <desc>Sport: ${activity.sport} | Distance: ${activity.distanceKm} km | Duration: ${activity.durationSec}s</desc>
  </metadata>
  <trk>
    <name>${cleanTitle}</name>
    <type>${activity.sport}</type>
    <trkseg>
${trkpts || `      <trkpt lat="37.7749" lon="-122.4194"><time>${startTime}</time></trkpt>`}
    </trkseg>
  </trk>
</gpx>`;
}

/**
 * Saves and opens the native system share sheet to export a GPX file.
 */
export async function shareActivityAsGpx(activity: ActivityRecord, route?: RunnerRoute): Promise<void> {
  const gpxContent = exportActivityToGpx(activity, route);
  const safeTitle = activity.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
  const fileUri = `${FileSystem.cacheDirectory}${safeTitle}_${Date.now()}.gpx`;

  await FileSystem.writeAsStringAsync(fileUri, gpxContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/gpx+xml',
      dialogTitle: `Export ${activity.title} (GPX)`,
      UTI: 'com.topografix.gpx',
    });
  }
}
