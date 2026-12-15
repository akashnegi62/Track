import React, { forwardRef, useMemo } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { RoutePoint } from '../types';
import { CameraMode } from './map/bridgeTypes';
import { RealMapView, RealMapViewRef } from './map/RealMapView';

export interface RouteMapCanvasProps {
  points?: RoutePoint[];
  coordinates?: [number, number][]; // [lng, lat][]
  remainingCoordinates?: [number, number][]; // [lng, lat][]
  currentLocation?: {
    latitude: number;
    longitude: number;
    heading?: number | null;
  } | null;
  center?: [number, number]; // [lng, lat]
  progress?: number; // 0 to 1
  highContrast?: boolean;
  isDark?: boolean;
  interactiveControls?: boolean;
  cameraMode?: CameraMode;
  onCameraModeChange?: (mode: CameraMode) => void;
  onMapReady?: () => void;
  autoFitBounds?: boolean;
  showFinishMarker?: boolean;
  routeColor?: string;
  routeWidth?: number;
  remainingColor?: string;
  remainingWidth?: number;
  terrain3dEnabled?: boolean;
  googleMapType?: 'roadmap' | 'satellite' | 'terrain';
  controlsPosition?: 'left' | 'right';
  controlsTop?: number;
  controlsBottom?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

// Center reference point (Ghaziabad / Sanjay Nagar / NCR)
const DEFAULT_CENTER: [number, number] = [77.4478, 28.6914];

/**
 * Converts 0-100 normalized points into geographic coordinates over real city streets.
 */
export function convertPointsToCoordinates(
  points: RoutePoint[],
  center: [number, number] = DEFAULT_CENTER
): [number, number][] {
  if (!points || points.length === 0) return [];
  const scale = 0.00032; // ~32m per unit
  const avgX = points.reduce((s, p) => s + p.x, 0) / points.length;
  const avgY = points.reduce((s, p) => s + p.y, 0) / points.length;

  return points.map((p) => [
    Number((center[0] + (p.x - avgX) * scale).toFixed(6)),
    Number((center[1] - (p.y - avgY) * scale).toFixed(6)),
  ]);
}

/**
 * Real Map Canvas:
 * Renders high-performance real-world vector and raster map tiles
 * with real streets, buildings, topography, and GPS runner telemetry.
 */
const RouteMapCanvas = forwardRef<RealMapViewRef, RouteMapCanvasProps>(
  (
    {
      points = [],
      coordinates,
      remainingCoordinates,
      currentLocation,
      center = DEFAULT_CENTER,
      progress = 1,
      isDark = true,
      interactiveControls = true,
      cameraMode = 'free',
      onCameraModeChange,
      onMapReady,
      autoFitBounds,
      showFinishMarker = true,
      routeColor = '#ECFF75',
      routeWidth = 3.5,
      remainingColor = '#888888',
      remainingWidth = 4,
      terrain3dEnabled = false,
      googleMapType = 'roadmap',
      controlsPosition = 'left',
      controlsTop = 108,
      controlsBottom,
      height,
      style,
    },
    ref
  ) => {
    // Compute real geo coordinates from points or use provided coordinates
    const allCoordinates = useMemo(() => {
      if (coordinates && coordinates.length > 0) return coordinates;
      return convertPointsToCoordinates(points, center);
    }, [coordinates, points, center]);

    // Handle route progress
    const displayedCoordinates = useMemo(() => {
      if (allCoordinates.length <= 1 || progress >= 1) return allCoordinates;
      const count = Math.max(2, Math.round(allCoordinates.length * Math.max(0.05, progress)));
      return allCoordinates.slice(0, count);
    }, [allCoordinates, progress]);

    // Active runner location puck (omit when showing a completed static route unless explicitly provided)
    const activeLocation = useMemo(() => {
      if (currentLocation !== undefined) return currentLocation;
      if (displayedCoordinates.length > 0) {
        return null;
      }
      return {
        longitude: center[0],
        latitude: center[1],
        heading: 0,
      };
    }, [currentLocation, displayedCoordinates, center]);

    return (
      <View style={[styles.wrapper, height ? { height } : styles.fill, style]}>
        <RealMapView
          ref={ref}
          coordinates={displayedCoordinates}
          remainingCoordinates={remainingCoordinates}
          currentLocation={activeLocation}
          initialCenter={center}
          initialZoom={15.2}
          isDark={isDark}
          cameraMode={cameraMode}
          onCameraModeChange={onCameraModeChange}
          onMapReady={onMapReady}
          autoFitBounds={autoFitBounds}
          showControls={interactiveControls}
          controlsPosition={controlsPosition}
          controlsTop={controlsTop}
          controlsBottom={controlsBottom}
          terrain3dEnabled={terrain3dEnabled}
          googleMapType={googleMapType}
          routeColor={routeColor}
          routeWidth={routeWidth}
          remainingColor={remainingColor}
          remainingWidth={remainingWidth}
          startPoint={allCoordinates.length > 0 ? (allCoordinates[0] ?? null) : null}
          finishPoint={
            showFinishMarker && allCoordinates.length > 1
              ? (allCoordinates[allCoordinates.length - 1] ?? null)
              : null
          }
        />
      </View>
    );
  }
);

export default RouteMapCanvas;

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#0F1012',
  },
  fill: {
    flex: 1,
  },
});
