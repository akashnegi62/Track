import {
  Compass,
  Layers,
  Map as MapIcon,
  Minus,
  Mountain,
  Navigation,
  Plus,
} from 'lucide-react-native';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import {
  CameraMode,
  CameraState,
  RNToWebViewMessage,
  WebViewToRNMessage,
} from './bridgeTypes';
import { getMapLibreHtml, MapLibreHtmlConfig } from './maplibreHtml';
import {
  DemSourceConfig,
  MAP_PROVIDERS,
  MapProviderConfig,
  resolveMapStyle,
} from '../../services/map/mapProviders';
import { Typography } from '../../theme/typography';

// Native WebView import with safe web fallback
let RNWebView: any = null;
if (Platform.OS !== 'web') {
  try {
    RNWebView = require('react-native-webview').WebView;
  } catch (e) {
    // web fallback
  }
}

export interface MapLibreViewRef {
  setCamera: (options: {
    center?: [number, number];
    zoom?: number;
    pitch?: number;
    bearing?: number;
  }) => void;
  setTerrain3d: (enabled: boolean, exaggeration?: number) => void;
  setHillshade: (enabled: boolean) => void;
  setCameraFollowMode: (mode: CameraMode) => void;
  setGoogleLayer: (layer: 'roadmap' | 'satellite' | 'terrain') => void;
  resetNorth: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitBounds: (bounds: [[number, number], [number, number]], padding?: number) => void;
  setReplayFrame: (frame: {
    location: [number, number];
    heading?: number | null;
    traveledCoordinates: [number, number][];
    remainingCoordinates: [number, number][];
    traveledColor?: string;
    traveledWidth?: number;
    remainingColor?: string;
    remainingWidth?: number;
    smoothFollow?: boolean;
  }) => void;
}

export type RealMapViewRef = MapLibreViewRef;

export interface RealMapViewProps {
  providerConfig?: MapProviderConfig;
  styleId?: string;
  customStyleUrl?: string;
  customDemSource?: DemSourceConfig | null;

  initialCenter?: [number, number]; // [lng, lat]
  initialZoom?: number;
  initialPitch?: number;
  initialBearing?: number;

  isDark?: boolean;
  terrain3dEnabled?: boolean;
  terrainExaggeration?: number;
  hillshadeEnabled?: boolean;
  buildings3dEnabled?: boolean;
  googleMapType?: 'roadmap' | 'satellite' | 'terrain';

  cameraMode?: CameraMode;
  onCameraModeChange?: (mode: CameraMode) => void;
  onCameraChange?: (camera: CameraState) => void;
  onMapReady?: () => void;

  currentLocation?: {
    latitude: number;
    longitude: number;
    heading?: number | null;
    accuracy?: number | null;
    altitude?: number | null;
  } | null;

  coordinates?: [number, number][]; // [lng, lat][]
  remainingCoordinates?: [number, number][]; // [lng, lat][]
  routeColor?: string;
  routeWidth?: number;
  remainingColor?: string;
  remainingWidth?: number;

  startPoint?: [number, number] | null;
  finishPoint?: [number, number] | null;

  showControls?: boolean;
  autoFitBounds?: boolean;
  controlsPosition?: 'left' | 'right';
  controlsTop?: number;
  controlsBottom?: number;
  style?: StyleProp<ViewStyle>;
}

export const RealMapView = forwardRef<RealMapViewRef, RealMapViewProps>(
  (
    {
      providerConfig = MAP_PROVIDERS.google_roadmap,
      styleId,
      customStyleUrl,
      customDemSource,
      initialCenter = [77.4478, 28.6914],
      initialZoom = 14,
      initialPitch = 0,
      initialBearing = 0,
      isDark = true,
      terrain3dEnabled = false,
      terrainExaggeration = 1.5,
      hillshadeEnabled = false,
      buildings3dEnabled = false,
      googleMapType: initialGoogleType = 'roadmap',
      cameraMode = 'free',
      onCameraModeChange,
      onCameraChange,
      onMapReady,
      currentLocation,
      coordinates,
      remainingCoordinates,
      routeColor = '#ECFF75',
      routeWidth = 3.5,
      remainingColor = '#888888',
      remainingWidth = 4,
      startPoint,
      finishPoint,
      showControls = true,
      autoFitBounds,
      controlsPosition = 'left',
      controlsTop = 108,
      controlsBottom,
      style,
    },
    ref
  ) => {
    const webViewRef = useRef<any>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    const [isMapReady, setIsMapReady] = useState<boolean>(false);
    const [is3DActive, setIs3DActive] = useState<boolean>(terrain3dEnabled);
    const [activeGoogleType, setActiveGoogleType] = useState<'roadmap' | 'satellite' | 'terrain'>(
      initialGoogleType
    );
    const [activeCameraMode, setActiveCameraMode] = useState<CameraMode>(cameraMode);
    const [bearing, setBearing] = useState<number>(initialBearing);

    const activeDemSource =
      customDemSource !== undefined ? customDemSource : providerConfig.defaultDemSource;

    const { style: resolvedStyle } = resolveMapStyle(
      providerConfig.id,
      styleId,
      customStyleUrl,
      isDark
    );

    // Initial config embedded directly in HTML to avoid postMessage startup race conditions
    const initialConfig: MapLibreHtmlConfig = useMemo(() => {
      const center =
        coordinates && coordinates.length > 0 ? coordinates[0] : initialCenter;
      return {
        style: resolvedStyle,
        initialCenter: center,
        initialZoom,
        initialPitch: is3DActive ? 55 : initialPitch,
        initialBearing,
        terrain3d: is3DActive,
        exaggeration: terrainExaggeration,
        demSource: activeDemSource,
        hillshade: hillshadeEnabled,
        buildings3d: buildings3dEnabled,
        cameraMode: activeCameraMode,
        coordinates,
        routeColor,
        routeWidth,
        currentLocation,
        startPoint:
          startPoint ?? (coordinates && coordinates.length > 0 ? coordinates[0] : null),
        finishPoint:
          finishPoint ??
          (coordinates && coordinates.length > 1
            ? coordinates[coordinates.length - 1]
            : null),
        isDark,
        googleMapType: activeGoogleType,
      };
    }, []);

    const htmlContent = useMemo(() => getMapLibreHtml(initialConfig), [initialConfig]);

    const postToMap = (msg: RNToWebViewMessage) => {
      const serialized = JSON.stringify(msg);
      if (Platform.OS === 'web') {
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(serialized, '*');
        }
      } else {
        if (webViewRef.current) {
          webViewRef.current.postMessage(serialized);
        }
      }
    };

    useImperativeHandle(ref, () => ({
      setCamera: (options) => {
        postToMap({ type: 'SET_CAMERA', payload: options });
      },
      setTerrain3d: (enabled, exaggeration = terrainExaggeration) => {
        setIs3DActive(enabled);
        postToMap({
          type: 'SET_TERRAIN_3D',
          payload: { enabled, exaggeration, demSource: activeDemSource },
        });
      },
      setHillshade: (enabled) => {
        postToMap({ type: 'SET_HILLSHADE', payload: { enabled } });
      },
      setCameraFollowMode: (mode) => {
        setActiveCameraMode(mode);
        onCameraModeChange?.(mode);
        postToMap({ type: 'SET_CAMERA_FOLLOW_MODE', payload: { mode } });
      },
      setGoogleLayer: (layer) => {
        setActiveGoogleType(layer);
        postToMap({ type: 'SET_GOOGLE_LAYER', payload: { layerType: layer } });
      },
      resetNorth: () => {
        setBearing(0);
        postToMap({ type: 'RESET_NORTH' });
      },
      zoomIn: () => {
        postToMap({ type: 'ZOOM_IN' });
      },
      zoomOut: () => {
        postToMap({ type: 'ZOOM_OUT' });
      },
      fitBounds: (bounds, padding = 40) => {
        postToMap({ type: 'FIT_BOUNDS', payload: { bounds, padding } });
      },
      setReplayFrame: (frame) => {
        postToMap({ type: 'SET_REPLAY_FRAME', payload: frame });
      },
    }));

    useEffect(() => {
      setActiveCameraMode(cameraMode);
      if (isMapReady) {
        postToMap({ type: 'SET_CAMERA_FOLLOW_MODE', payload: { mode: cameraMode } });
      }
    }, [cameraMode, isMapReady]);

    // Listen to messages from Google Maps
    const handleMapMessage = (msg: WebViewToRNMessage) => {
      switch (msg.type) {
        case 'MAP_READY':
          setIsMapReady(true);
          onMapReady?.();
          break;
        case 'CAMERA_CHANGED':
          setBearing(Math.round(msg.payload.bearing));
          onCameraChange?.(msg.payload);
          break;
        case 'CAMERA_MODE_CHANGED':
          setActiveCameraMode(msg.payload.mode);
          onCameraModeChange?.(msg.payload.mode);
          break;
        case 'MAP_ERROR':
          break;
        case 'LOG':
          break;
      }
    };

    // Auto mark ready after short timeout
    useEffect(() => {
      const timer = setTimeout(() => {
        setIsMapReady(true);
      }, 800);
      return () => clearTimeout(timer);
    }, []);

    // Web iframe message listener
    useEffect(() => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const handleWindowMsg = (e: MessageEvent) => {
          try {
            const data: WebViewToRNMessage =
              typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
            if (data && data.type) {
              handleMapMessage(data);
            }
          } catch {}
        };
        window.addEventListener('message', handleWindowMsg);
        return () => window.removeEventListener('message', handleWindowMsg);
      }
    }, []);

    // Synchronize current GPS location
    useEffect(() => {
      if (isMapReady && currentLocation) {
        postToMap({
          type: 'SET_CURRENT_LOCATION',
          payload: {
            coordinates: [currentLocation.longitude, currentLocation.latitude],
            heading: currentLocation.heading,
            accuracy: currentLocation.accuracy,
            altitude: currentLocation.altitude,
          },
        });
      }
    }, [isMapReady, currentLocation]);

    // Synchronize route coordinates
    useEffect(() => {
      if (isMapReady) {
        if (coordinates && coordinates.length > 0) {
          postToMap({
            type: 'SET_ROUTE_GEOJSON',
            payload: {
              geojson: {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates,
                },
              },
              color: routeColor,
              width: routeWidth,
            },
          });

          const shouldFitBounds =
            autoFitBounds !== undefined ? autoFitBounds : activeCameraMode === 'free';

          if (shouldFitBounds) {
            // Auto fit bounds
            let minLng = Infinity,
              maxLng = -Infinity,
              minLat = Infinity,
              maxLat = -Infinity;
            for (const [lng, lat] of coordinates) {
              if (lng < minLng) minLng = lng;
              if (lng > maxLng) maxLng = lng;
              if (lat < minLat) minLat = lat;
              if (lat > maxLat) maxLat = lat;
            }
            if (minLng < Infinity && maxLng > -Infinity && (minLng !== maxLng || minLat !== maxLat)) {
              postToMap({
                type: 'FIT_BOUNDS',
                payload: {
                  bounds: [
                    [minLng, minLat],
                    [maxLng, maxLat],
                  ],
                  padding: 40,
                },
              });
            } else if (coordinates.length === 1) {
              postToMap({
                type: 'SET_CAMERA',
                payload: {
                  center: coordinates[0],
                },
              });
            }
          }
        } else {
          // Clear route line
          postToMap({
            type: 'SET_ROUTE_GEOJSON',
            payload: {
              geojson: {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: [],
                },
              },
              color: routeColor,
              width: routeWidth,
            },
          });
        }
      }
    }, [isMapReady, coordinates, routeColor, routeWidth]);

    // Synchronize remaining route coordinates (for dual-tone replay routes)
    useEffect(() => {
      if (isMapReady && remainingCoordinates !== undefined) {
        postToMap({
          type: 'SET_REMAINING_ROUTE_GEOJSON',
          payload: {
            geojson: {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: remainingCoordinates,
              },
            },
            color: remainingColor,
            width: remainingWidth,
          },
        });
      }
    }, [isMapReady, remainingCoordinates, remainingColor, remainingWidth]);

    // Synchronize start & finish markers
    useEffect(() => {
      if (isMapReady) {
        const resolvedStart =
          startPoint !== undefined
            ? startPoint
            : coordinates && coordinates.length > 0
              ? coordinates[0]
              : null;
        const resolvedFinish =
          finishPoint !== undefined
            ? finishPoint
            : coordinates && coordinates.length > 1
              ? coordinates[coordinates.length - 1]
              : null;

        postToMap({
          type: 'SET_START_FINISH_MARKERS',
          payload: {
            start: resolvedStart,
            finish: resolvedFinish,
          },
        });
      }
    }, [isMapReady, startPoint, finishPoint, coordinates]);

    const handleSwitchGoogleType = (type: 'roadmap' | 'satellite' | 'terrain') => {
      setActiveGoogleType(type);
      postToMap({ type: 'SET_GOOGLE_LAYER', payload: { layerType: type } });
    };

    const toggleCameraFollow = () => {
      const nextMode: CameraMode = activeCameraMode === 'free' ? 'follow' : 'free';
      setActiveCameraMode(nextMode);
      onCameraModeChange?.(nextMode);
      postToMap({ type: 'SET_CAMERA_FOLLOW_MODE', payload: { mode: nextMode } });
    };

    const togglePitch = () => {
      postToMap({ type: 'PITCH_TILT' });
    };

    return (
      <View style={[styles.container, style]}>
        {Platform.OS === 'web' ? (
          <iframe
            ref={iframeRef}
            srcDoc={htmlContent}
            style={webIframeStyle}
            title="Google Maps Free Tier"
          />
        ) : RNWebView ? (
          <RNWebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: htmlContent }}
            onMessage={(e: any) => {
              try {
                const parsed = JSON.parse(e.nativeEvent.data);
                handleMapMessage(parsed);
              } catch {}
            }}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowFileAccess={true}
            style={styles.webView}
            androidLayerType="hardware"
          />
        ) : (
          <View style={styles.fallbackBox}>
            <Text style={{ color: '#A1A1AA' }}>Map unavailable</Text>
          </View>
        )}

        {/* Loading Overlay */}
        {!isMapReady && (
          <View style={[styles.loadingOverlay, { backgroundColor: isDark ? '#111214' : '#F4F4F5' }]}>
            <ActivityIndicator size="small" color="#ECFF75" />
            <Text style={[styles.loadingText, { color: isDark ? '#A1A1AA' : '#71717A' }]}>
              CONNECTING TO GOOGLE MAPS...
            </Text>
          </View>
        )}

        {/* Floating Google Maps Controls */}
        {showControls && isMapReady && (
          <View
            style={[
              styles.floatingControls,
              controlsPosition === 'left' ? { left: 14 } : { right: 14 },
              controlsBottom !== undefined ? { bottom: controlsBottom } : { top: controlsTop },
            ]}
          >
            {/* Layer Switcher: Road / Sat / Terrain */}
            <View style={styles.layerSwitcherGroup}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleSwitchGoogleType('roadmap')}
                style={[
                  styles.layerMiniBtn,
                  activeGoogleType === 'roadmap' && styles.layerMiniBtnActive,
                ]}
                accessibilityLabel="Google Road Map"
              >
                <MapIcon
                  size={14}
                  color={activeGoogleType === 'roadmap' ? '#111214' : '#ECFF75'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleSwitchGoogleType('satellite')}
                style={[
                  styles.layerMiniBtn,
                  activeGoogleType === 'satellite' && styles.layerMiniBtnActive,
                ]}
                accessibilityLabel="Google Satellite"
              >
                <Layers
                  size={14}
                  color={activeGoogleType === 'satellite' ? '#111214' : '#ECFF75'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleSwitchGoogleType('terrain')}
                style={[
                  styles.layerMiniBtn,
                  activeGoogleType === 'terrain' && styles.layerMiniBtnActive,
                ]}
                accessibilityLabel="Google Terrain"
              >
                <Mountain
                  size={14}
                  color={activeGoogleType === 'terrain' ? '#111214' : '#ECFF75'}
                />
              </TouchableOpacity>
            </View>

            {/* Reset Compass */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setBearing(0);
                postToMap({ type: 'RESET_NORTH' });
              }}
              style={[
                styles.controlBtn,
                {
                  backgroundColor: 'rgba(24, 25, 29, 0.92)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                },
              ]}
              accessibilityLabel="Reset Compass to North"
            >
              <View style={{ transform: [{ rotate: `${-bearing}deg` }] }}>
                <Compass size={16} color="#ECFF75" />
              </View>
            </TouchableOpacity>

            {/* Pitch Tilt Perspective */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={togglePitch}
              style={[
                styles.controlBtn,
                {
                  backgroundColor: 'rgba(24, 25, 29, 0.92)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                },
              ]}
              accessibilityLabel="Tilt 3D Perspective"
            >
              <Layers size={16} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Follow / Free Camera */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={toggleCameraFollow}
              style={[
                styles.controlBtn,
                {
                  backgroundColor:
                    activeCameraMode !== 'free' ? '#ECFF75' : 'rgba(24, 25, 29, 0.92)',
                  borderColor:
                    activeCameraMode !== 'free' ? '#ECFF75' : 'rgba(255, 255, 255, 0.16)',
                },
              ]}
              accessibilityLabel="Toggle Camera Follow"
            >
              <Navigation
                size={16}
                color={activeCameraMode !== 'free' ? '#111214' : '#FFFFFF'}
              />
            </TouchableOpacity>

            {/* Zoom In */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => postToMap({ type: 'ZOOM_IN' })}
              style={[
                styles.controlBtn,
                {
                  backgroundColor: 'rgba(24, 25, 29, 0.92)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                },
              ]}
              accessibilityLabel="Zoom In"
            >
              <Plus size={16} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Zoom Out */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => postToMap({ type: 'ZOOM_OUT' })}
              style={[
                styles.controlBtn,
                {
                  backgroundColor: 'rgba(24, 25, 29, 0.92)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                },
              ]}
              accessibilityLabel="Zoom Out"
            >
              <Minus size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }
);

export const MapLibreView = RealMapView;

const webIframeStyle: any = {
  width: '100%',
  height: '100%',
  border: 'none',
  display: 'block',
  overflow: 'hidden',
  backgroundColor: '#111214',
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#111214',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
  },
  loadingText: {
    fontSize: 10,
    fontFamily: Typography.fontSansBold,
    letterSpacing: 0.8,
  },
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingControls: {
    position: 'absolute',
    left: 14,
    gap: 8,
    zIndex: 20,
  },
  layerSwitcherGroup: {
    borderRadius: 18,
    backgroundColor: 'rgba(24, 25, 29, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    padding: 3,
    gap: 4,
    alignItems: 'center',
  },
  layerMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerMiniBtnActive: {
    backgroundColor: '#ECFF75',
  },
  controlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
});
