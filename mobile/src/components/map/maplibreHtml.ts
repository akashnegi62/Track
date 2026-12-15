export interface MapLibreHtmlConfig {
  style?: string | Record<string, unknown>;
  initialCenter?: [number, number]; // [lng, lat]
  initialZoom?: number;
  initialPitch?: number;
  initialBearing?: number;
  terrain3d?: boolean;
  exaggeration?: number;
  demSource?: any;
  hillshade?: boolean;
  buildings3d?: boolean;
  cameraMode?: 'follow' | 'follow_heading' | 'free';
  coordinates?: [number, number][];
  routeColor?: string;
  routeWidth?: number;
  currentLocation?: {
    latitude: number;
    longitude: number;
    heading?: number | null;
  } | null;
  startPoint?: [number, number] | null;
  finishPoint?: [number, number] | null;
  isDark?: boolean;
  googleMapType?: 'roadmap' | 'satellite' | 'terrain';
}

export function getMapLibreHtml(initialConfig?: MapLibreHtmlConfig): string {
  const serializedConfig = JSON.stringify(initialConfig || null);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Google Maps Free Tier</title>
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: #111214; }
    
    /* GPS Current Location Puck */
    .gps-puck {
      position: relative;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .gps-pulse {
      position: absolute;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: rgba(236, 255, 117, 0.45);
      animation: puck-pulse 2s infinite ease-out;
    }
    .gps-core {
      position: relative;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #DDF833;
      border: 2.5px solid #111214;
      box-shadow: 0 0 8px rgba(0,0,0,0.7);
      z-index: 2;
    }
    .gps-heading-cone {
      position: absolute;
      top: -14px;
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-bottom: 16px solid #ECFF75;
      opacity: 0.95;
      transform-origin: 50% 29px;
      transition: transform 0.2s ease-out;
    }
    @keyframes puck-pulse {
      0% { transform: scale(0.6); opacity: 0.95; }
      100% { transform: scale(2.4); opacity: 0; }
    }

    /* Start & Finish Markers - minimalist circular dots matching start dot style */
    .start-marker, .finish-marker {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ECFF75;
      border: 2.5px solid #111214;
      box-shadow: 0 0 8px rgba(0, 0, 0, 0.65);
    }

    /* Google Maps Watermark Attribution */
    .maplibregl-ctrl-attrib {
      font-size: 10px !important;
      background: rgba(17, 18, 20, 0.85) !important;
      color: #E4E4E7 !important;
      padding: 3px 8px !important;
      border-radius: 4px !important;
      margin: 6px !important;
    }
    .maplibregl-ctrl-attrib a { color: #ECFF75 !important; text-decoration: none !important; font-weight: bold; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function() {
      var map = null;
      var mapLoaded = false;
      var currentMode = 'free';
      var currentLocationMarker = null;
      var headingConeEl = null;
      var startMarker = null;
      var finishMarker = null;
      var currentDemConfig = null;
      var is3dTerrainActive = false;
      var pendingLocation = null;
      var pendingRoute = null;
      var pendingRemainingRoute = null;
      var pendingMarkers = null;
      var pendingBounds = null;
      var lastRouteData = null;
      var lastRemainingRouteData = null;
      var lastRouteColor = '#ECFF75';
      var lastRouteWidth = 3.5;
      var lastRemainingColor = '#888888';
      var lastRemainingWidth = 4;
      var embeddedConfig = ${serializedConfig};

      function sendToRN(type, payload) {
        var msg = JSON.stringify({ type: type, payload: payload });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        }
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      function createPuckElement() {
        var container = document.createElement('div');
        container.className = 'gps-puck';

        var pulse = document.createElement('div');
        pulse.className = 'gps-pulse';

        var cone = document.createElement('div');
        cone.className = 'gps-heading-cone';
        headingConeEl = cone;

        var core = document.createElement('div');
        core.className = 'gps-core';

        container.appendChild(pulse);
        container.appendChild(cone);
        container.appendChild(core);
        return container;
      }

      // Google Maps Tile Sources (Free Tier - 0 API Key Required)
      function getGoogleTileStyle(mapType) {
        var lyr = 'm'; // default roadmap
        if (mapType === 'satellite') lyr = 'y'; // hybrid satellite
        else if (mapType === 'terrain') lyr = 'p'; // terrain

        return {
          version: 8,
          sources: {
            'google-tiles': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=' + lyr + '&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=' + lyr + '&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=' + lyr + '&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=' + lyr + '&x={x}&y={y}&z={z}'
              ],
              tileSize: 256,
              attribution: 'Map data © Google'
            }
          },
          layers: [
            {
              id: 'google-layer',
              type: 'raster',
              source: 'google-tiles',
              minzoom: 0,
              maxzoom: 22
            }
          ]
        };
      }

      function initMap(config) {
        if (!config || map) return;
        try {
          currentMode = config.cameraMode || 'free';
          currentDemConfig = config.demSource || {
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            maxzoom: 15
          };

          var initialCenter = [77.4478, 28.6914];
          if (config.currentLocation && config.currentLocation.longitude && config.currentLocation.latitude) {
            initialCenter = [config.currentLocation.longitude, config.currentLocation.latitude];
          } else if (config.coordinates && config.coordinates.length > 0) {
            initialCenter = config.coordinates[0];
          } else if (config.initialCenter && config.initialCenter.length === 2) {
            initialCenter = config.initialCenter;
          }

          var activeStyle = config.style || getGoogleTileStyle(config.googleMapType || 'roadmap');

          map = new maplibregl.Map({
            container: 'map',
            style: activeStyle,
            center: initialCenter,
            zoom: config.initialZoom !== undefined ? config.initialZoom : 14.5,
            pitch: config.initialPitch !== undefined ? config.initialPitch : 0,
            bearing: config.initialBearing !== undefined ? config.initialBearing : 0,
            attributionControl: true,
            maxPitch: 85
          });

          function onUserDrag() {
            if (currentMode !== 'free') {
              currentMode = 'free';
              sendToRN('CAMERA_MODE_CHANGED', { mode: 'free' });
            }
          }
          map.on('dragstart', onUserDrag);
          map.on('rotatestart', onUserDrag);
          map.on('pitchstart', onUserDrag);

          map.on('moveend', function() {
            var c = map.getCenter();
            var b = map.getBounds();
            sendToRN('CAMERA_CHANGED', {
              center: [c.lng, c.lat],
              zoom: map.getZoom(),
              pitch: map.getPitch(),
              bearing: map.getBearing(),
              bounds: [[b.getWest(), b.getSouth()], [b.getEast(), b.getNorth()]]
            });
          });

          map.on('load', function() {
            mapLoaded = true;
            setupRouteLayers();

            if (config.terrain3d) {
              setTerrain3D(true, config.exaggeration || 1.5, currentDemConfig);
            }
            if (config.hillshade) {
              setHillshade(true);
            }

            if (config.coordinates && config.coordinates.length > 0) {
              updateRouteGeoJson(
                { type: 'Feature', geometry: { type: 'LineString', coordinates: config.coordinates } },
                config.routeColor || '#ECFF75',
                config.routeWidth || 3.5
              );

              var coords = config.coordinates;
              var minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
              for (var i = 0; i < coords.length; i++) {
                if (coords[i][0] < minLng) minLng = coords[i][0];
                if (coords[i][0] > maxLng) maxLng = coords[i][0];
                if (coords[i][1] < minLat) minLat = coords[i][1];
                if (coords[i][1] > maxLat) maxLat = coords[i][1];
              }
              if (minLng < Infinity && maxLng > -Infinity && (minLng !== maxLng || minLat !== maxLat)) {
                map.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 45, duration: 0 });
              }
            }

            if (config.currentLocation) {
              updateCurrentLocation(
                [config.currentLocation.longitude, config.currentLocation.latitude],
                config.currentLocation.heading
              );
            }

            updateStartFinishMarkers(
              config.startPoint || (config.coordinates && config.coordinates.length > 0 ? config.coordinates[0] : null),
              config.finishPoint || (config.coordinates && config.coordinates.length > 1 ? config.coordinates[config.coordinates.length - 1] : null)
            );

            // Flush any queued messages sent before map load completed
            if (pendingRemainingRoute) {
              updateRemainingRouteGeoJson(pendingRemainingRoute.geojson, pendingRemainingRoute.color, pendingRemainingRoute.width);
              pendingRemainingRoute = null;
            }
            if (pendingRoute) {
              updateRouteGeoJson(pendingRoute.geojson, pendingRoute.color, pendingRoute.width);
              pendingRoute = null;
            }
            if (pendingMarkers) {
              updateStartFinishMarkers(pendingMarkers.start, pendingMarkers.finish);
              pendingMarkers = null;
            }
            if (pendingLocation) {
              updateCurrentLocation(pendingLocation.coords, pendingLocation.heading);
              pendingLocation = null;
            }
            if (pendingBounds) {
              map.fitBounds(pendingBounds.bounds, {
                padding: pendingBounds.padding || 40,
                duration: 600
              });
              pendingBounds = null;
            }

            sendToRN('MAP_READY', { isLoaded: true });
          });

          map.on('error', function(e) {
            sendToRN('MAP_ERROR', { error: e.error ? e.error.message : 'Map error' });
          });

        } catch (err) {
          sendToRN('MAP_ERROR', { error: err.message });
        }
      }

      function setupRouteLayers() {
        if (!map) return;

        if (!map.getSource('remaining-route-source')) {
          map.addSource('remaining-route-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: [] }
            }
          });
        }

        if (!map.getLayer('remaining-route-line')) {
          map.addLayer({
            id: 'remaining-route-line',
            type: 'line',
            source: 'remaining-route-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': lastRemainingColor || '#888888',
              'line-width': lastRemainingWidth || 4,
              'line-opacity': 0.6
            }
          });
        }

        if (!map.getSource('route-source')) {
          map.addSource('route-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: [] }
            }
          });
        }

        if (!map.getLayer('route-casing')) {
          map.addLayer({
            id: 'route-casing',
            type: 'line',
            source: 'route-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#0B0F17',
              'line-width': lastRouteWidth + 2.5,
              'line-opacity': 0.88
            }
          });
        }

        if (!map.getLayer('route-line')) {
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': lastRouteColor || '#ECFF75',
              'line-width': lastRouteWidth,
              'line-opacity': 0.98
            }
          });
        }

        if (lastRemainingRouteData) {
          var remSrc = map.getSource('remaining-route-source');
          if (remSrc) remSrc.setData(lastRemainingRouteData);
        }
        if (lastRouteData) {
          var src = map.getSource('route-source');
          if (src) src.setData(lastRouteData);
        }
      }

      function setTerrain3D(enabled, exaggeration, demConfig) {
        if (!map) return;
        var sourceConfig = demConfig || currentDemConfig;

        if (enabled && sourceConfig && sourceConfig.tiles && sourceConfig.tiles.length > 0) {
          try {
            if (!map.getSource('terrain-dem')) {
              map.addSource('terrain-dem', {
                type: 'raster-dem',
                tiles: sourceConfig.tiles,
                tileSize: sourceConfig.tileSize || 256,
                encoding: sourceConfig.encoding || 'terrarium',
                maxzoom: 15
              });
            }
            map.setTerrain({
              source: 'terrain-dem',
              exaggeration: exaggeration || 1.5
            });
            is3dTerrainActive = true;
          } catch (e) {
            sendToRN('LOG', { level: 'warn', message: 'Terrain 3D error: ' + e.message });
          }
        } else {
          try {
            map.setTerrain(null);
            is3dTerrainActive = false;
          } catch (e) {}
        }
      }

      function setHillshade(enabled) {
        if (!map) return;
        try {
          if (enabled) {
            if (map.getSource('terrain-dem') && !map.getLayer('hillshade-layer')) {
              var firstLayerId = map.getStyle().layers[0] ? map.getStyle().layers[0].id : undefined;
              map.addLayer({
                id: 'hillshade-layer',
                type: 'hillshade',
                source: 'terrain-dem',
                paint: {
                  'hillshade-exaggeration': 0.5,
                  'hillshade-shadow-color': '#000000',
                  'hillshade-highlight-color': '#FFFFFF'
                }
              }, firstLayerId);
            }
          } else {
            if (map.getLayer('hillshade-layer')) {
              map.removeLayer('hillshade-layer');
            }
          }
        } catch (e) {}
      }

      function switchGoogleLayer(layerType) {
        if (!map) return;
        var style = getGoogleTileStyle(layerType);
        map.setStyle(style);
        map.once('style.load', function() {
          setupRouteLayers();
        });
      }

      function updateCurrentLocation(coords, heading) {
        if (!map || !mapLoaded) {
          pendingLocation = { coords: coords, heading: heading };
          return;
        }
        var lngLat = [coords[0], coords[1]];
        var isFirstMarker = !currentLocationMarker;

        if (isFirstMarker) {
          var el = createPuckElement();
          currentLocationMarker = new maplibregl.Marker({ element: el })
            .setLngLat(lngLat)
            .addTo(map);
        } else {
          currentLocationMarker.setLngLat(lngLat);
        }

        if (headingConeEl) {
          if (heading !== null && heading !== undefined) {
            headingConeEl.style.display = 'block';
            headingConeEl.style.transform = 'rotate(' + Math.round(heading) + 'deg)';
          } else {
            headingConeEl.style.display = 'none';
          }
        }

        if (currentMode === 'follow') {
          map.easeTo({ center: lngLat, duration: isFirstMarker ? 350 : 600 });
        } else if (currentMode === 'follow_heading') {
          map.easeTo({
            center: lngLat,
            bearing: heading || 0,
            pitch: 50,
            duration: isFirstMarker ? 350 : 600
          });
        }
      }

      function updateRouteGeoJson(geojson, color, width) {
        var data = geojson || { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } };
        lastRouteData = data;
        if (color) lastRouteColor = color;
        if (width) lastRouteWidth = width;

        if (!map || !mapLoaded) {
          pendingRoute = { geojson: data, color: color, width: width };
          return;
        }
        var source = map.getSource('route-source');
        if (source) {
          source.setData(data);
        }
        if (color && map.getLayer('route-line')) {
          map.setPaintProperty('route-line', 'line-color', color);
        }
        if (width) {
          if (map.getLayer('route-line')) {
            map.setPaintProperty('route-line', 'line-width', width);
          }
          if (map.getLayer('route-casing')) {
            map.setPaintProperty('route-casing', 'line-width', width + 2.5);
          }
        }
      }

      function updateRemainingRouteGeoJson(geojson, color, width) {
        var data = geojson || { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } };
        lastRemainingRouteData = data;
        if (color) lastRemainingColor = color;
        if (width) lastRemainingWidth = width;

        if (!map || !mapLoaded) {
          pendingRemainingRoute = { geojson: data, color: color, width: width };
          return;
        }
        var source = map.getSource('remaining-route-source');
        if (source) {
          source.setData(data);
        }
        if (color && map.getLayer('remaining-route-line')) {
          map.setPaintProperty('remaining-route-line', 'line-color', color);
        }
        if (width && map.getLayer('remaining-route-line')) {
          map.setPaintProperty('remaining-route-line', 'line-width', width);
        }
      }

      function updateReplayFrame(payload) {
        if (!payload) return;
        updateRemainingRouteGeoJson(
          { type: 'Feature', geometry: { type: 'LineString', coordinates: payload.remainingCoordinates || [] } },
          payload.remainingColor || '#888888',
          payload.remainingWidth || 4
        );
        updateRouteGeoJson(
          { type: 'Feature', geometry: { type: 'LineString', coordinates: payload.traveledCoordinates || [] } },
          payload.traveledColor || '#DDF833',
          payload.traveledWidth || 5
        );

        if (!map || !mapLoaded || !payload.location) return;
        var lngLat = payload.location;
        var isFirstMarker = !currentLocationMarker;
        if (isFirstMarker) {
          var el = createPuckElement();
          currentLocationMarker = new maplibregl.Marker({ element: el })
            .setLngLat(lngLat)
            .addTo(map);
        } else {
          currentLocationMarker.setLngLat(lngLat);
        }

        if (headingConeEl) {
          if (payload.heading !== null && payload.heading !== undefined) {
            headingConeEl.style.display = 'block';
            headingConeEl.style.transform = 'rotate(' + Math.round(payload.heading) + 'deg)';
          } else {
            headingConeEl.style.display = 'none';
          }
        }

        if (currentMode === 'follow' || currentMode === 'follow_heading') {
          if (payload.smoothFollow) {
            // Instant center update avoids 600ms easeTo restart stutter at 60fps while preserving 3D pitch & zoom
            map.setCenter(lngLat);
          } else {
            map.easeTo({ center: lngLat, duration: 350 });
          }
        }
      }

      function updateStartFinishMarkers(start, finish) {
        if (!map || !mapLoaded) {
          pendingMarkers = { start: start, finish: finish };
          return;
        }

        if (start) {
          if (!startMarker) {
            var sEl = document.createElement('div');
            sEl.className = 'start-marker';
            startMarker = new maplibregl.Marker({ element: sEl }).setLngLat(start).addTo(map);
          } else {
            startMarker.setLngLat(start);
          }
        } else if (startMarker) {
          startMarker.remove();
          startMarker = null;
        }

        if (finish) {
          if (!finishMarker) {
            var fEl = document.createElement('div');
            fEl.className = 'finish-marker';
            finishMarker = new maplibregl.Marker({ element: fEl }).setLngLat(finish).addTo(map);
          } else {
            finishMarker.setLngLat(finish);
          }
        } else if (finishMarker) {
          finishMarker.remove();
          finishMarker = null;
        }
      }

      function handleMessage(event) {
        try {
          var msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (!msg || !msg.type) return;

          switch (msg.type) {
            case 'INIT':
              initMap(msg.payload);
              break;

            case 'SET_GOOGLE_LAYER':
              switchGoogleLayer(msg.payload.layerType);
              break;

            case 'SET_STYLE':
              if (map) {
                map.setStyle(msg.payload.style);
                map.once('style.load', function() {
                  setupRouteLayers();
                });
              }
              break;

            case 'SET_TERRAIN_3D':
              setTerrain3D(msg.payload.enabled, msg.payload.exaggeration, msg.payload.demSource);
              break;

            case 'SET_HILLSHADE':
              setHillshade(msg.payload.enabled);
              break;

            case 'SET_CAMERA':
              if (map) {
                var p = msg.payload;
                map.easeTo({
                  center: p.center || map.getCenter(),
                  zoom: p.zoom !== undefined ? p.zoom : map.getZoom(),
                  pitch: p.pitch !== undefined ? p.pitch : map.getPitch(),
                  bearing: p.bearing !== undefined ? p.bearing : map.getBearing(),
                  duration: p.duration !== undefined ? p.duration : 600
                });
              }
              break;

            case 'SET_CAMERA_FOLLOW_MODE':
              currentMode = msg.payload.mode;
              if (currentMode === 'follow' && currentLocationMarker) {
                map.easeTo({ center: currentLocationMarker.getLngLat(), duration: 600 });
              } else if (currentMode === 'follow_heading' && currentLocationMarker) {
                map.easeTo({
                  center: currentLocationMarker.getLngLat(),
                  pitch: 50,
                  duration: 600
                });
              }
              break;

            case 'RESET_NORTH':
              if (map) {
                map.easeTo({ bearing: 0, pitch: 0, duration: 600 });
              }
              break;

            case 'ZOOM_IN':
              if (map) map.zoomIn();
              break;

            case 'ZOOM_OUT':
              if (map) map.zoomOut();
              break;

            case 'PITCH_TILT':
              if (map) {
                var newPitch = msg.payload && msg.payload.pitch !== undefined
                  ? msg.payload.pitch
                  : (map.getPitch() > 20 ? 0 : 55);
                map.easeTo({ pitch: newPitch, duration: 600 });
              }
              break;

            case 'FIT_BOUNDS':
              if (msg.payload.bounds) {
                if (map && mapLoaded) {
                  map.fitBounds(msg.payload.bounds, {
                    padding: msg.payload.padding || 40,
                    duration: 800
                  });
                } else {
                  pendingBounds = msg.payload;
                }
              }
              break;

            case 'SET_CURRENT_LOCATION':
              updateCurrentLocation(msg.payload.coordinates, msg.payload.heading);
              break;

            case 'SET_ROUTE_GEOJSON':
              updateRouteGeoJson(msg.payload.geojson, msg.payload.color, msg.payload.width);
              break;

            case 'SET_REMAINING_ROUTE_GEOJSON':
              updateRemainingRouteGeoJson(msg.payload.geojson, msg.payload.color, msg.payload.width);
              break;

            case 'SET_REPLAY_FRAME':
              updateReplayFrame(msg.payload);
              break;

            case 'SET_START_FINISH_MARKERS':
              updateStartFinishMarkers(msg.payload.start, msg.payload.finish);
              break;
          }
        } catch (e) {
          sendToRN('LOG', { level: 'error', message: 'Parse error: ' + e.message });
        }
      }

      window.addEventListener('message', handleMessage);
      document.addEventListener('message', handleMessage);

      if (embeddedConfig) {
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', function() { initMap(embeddedConfig); });
        } else {
          initMap(embeddedConfig);
        }
      }
    })();
  </script>
</body>
</html>`;
}
