export type MapProviderId =
  | 'google_roadmap'
  | 'google_satellite'
  | 'google_terrain'
  | 'google_dark'
  | 'openfreemap'
  | 'custom';

export type DemEncoding = 'terrarium' | 'mapbox';

export interface DemSourceConfig {
  id: string;
  name: string;
  tiles: string[];
  encoding: DemEncoding;
  tileSize: number;
  maxzoom: number;
  minzoom: number;
  attribution: string;
}

export interface MapStylePreset {
  id: string;
  name: string;
  styleUrl?: string;
  styleJson?: Record<string, unknown>;
  attribution: string;
}

export interface MapProviderConfig {
  id: MapProviderId;
  name: string;
  defaultStyleId: string;
  styles: MapStylePreset[];
  defaultDemSource: DemSourceConfig | null;
  caching: {
    enabled: boolean;
    ttlDays: number;
    maxCacheSizeBytes: number;
  };
}

export const PUBLIC_DEM_SOURCES: Record<string, DemSourceConfig> = {
  awsTerrarium: {
    id: 'aws-terrarium-dem',
    name: 'AWS Terrain Tiles (Global DEM)',
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    encoding: 'terrarium',
    tileSize: 256,
    minzoom: 0,
    maxzoom: 15,
    attribution: 'Elevation: AWS Open Data / Mapzen',
  },
};

/**
 * Google Maps Free Tier Map Provider Configurations.
 * Uses official Google Maps tile server nodes (mt0..mt3) - 100% free tier, zero API key required.
 */
export const MAP_PROVIDERS: Record<MapProviderId, MapProviderConfig> = {
  google_roadmap: {
    id: 'google_roadmap',
    name: 'Google Maps (Roadmap)',
    defaultStyleId: 'roadmap',
    styles: [
      {
        id: 'roadmap',
        name: 'Google Roadmap',
        styleJson: {
          version: 8,
          sources: {
            'google-roadmap-source': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              attribution: 'Map data © Google Maps',
            },
          },
          layers: [
            {
              id: 'google-roadmap-layer',
              type: 'raster',
              source: 'google-roadmap-source',
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        },
        attribution: '© Google Maps',
      },
    ],
    defaultDemSource: PUBLIC_DEM_SOURCES.awsTerrarium ?? null,
    caching: {
      enabled: true,
      ttlDays: 30,
      maxCacheSizeBytes: 500 * 1024 * 1024,
    },
  },
  google_satellite: {
    id: 'google_satellite',
    name: 'Google Maps (Satellite / Hybrid)',
    defaultStyleId: 'satellite',
    styles: [
      {
        id: 'satellite',
        name: 'Google Satellite Hybrid',
        styleJson: {
          version: 8,
          sources: {
            'google-sat-source': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              attribution: 'Imagery © Google Maps, Maxar Technologies',
            },
          },
          layers: [
            {
              id: 'google-sat-layer',
              type: 'raster',
              source: 'google-sat-source',
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        },
        attribution: '© Google Maps',
      },
    ],
    defaultDemSource: PUBLIC_DEM_SOURCES.awsTerrarium ?? null,
    caching: {
      enabled: true,
      ttlDays: 30,
      maxCacheSizeBytes: 500 * 1024 * 1024,
    },
  },
  google_terrain: {
    id: 'google_terrain',
    name: 'Google Maps (Terrain 3D)',
    defaultStyleId: 'terrain',
    styles: [
      {
        id: 'terrain',
        name: 'Google Terrain',
        styleJson: {
          version: 8,
          sources: {
            'google-terrain-source': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              attribution: 'Terrain data © Google Maps',
            },
          },
          layers: [
            {
              id: 'google-terrain-layer',
              type: 'raster',
              source: 'google-terrain-source',
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        },
        attribution: '© Google Maps',
      },
    ],
    defaultDemSource: PUBLIC_DEM_SOURCES.awsTerrarium ?? null,
    caching: {
      enabled: true,
      ttlDays: 30,
      maxCacheSizeBytes: 500 * 1024 * 1024,
    },
  },
  google_dark: {
    id: 'google_dark',
    name: 'Google Maps (Dark Mode)',
    defaultStyleId: 'dark',
    styles: [
      {
        id: 'dark',
        name: 'Google Maps Dark Mode',
        styleJson: {
          version: 8,
          sources: {
            'google-roadmap-source': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              attribution: '© Google Maps',
            },
          },
          layers: [
            {
              id: 'google-roadmap-layer',
              type: 'raster',
              source: 'google-roadmap-source',
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        },
        attribution: '© Google Maps',
      },
    ],
    defaultDemSource: PUBLIC_DEM_SOURCES.awsTerrarium ?? null,
    caching: {
      enabled: true,
      ttlDays: 30,
      maxCacheSizeBytes: 500 * 1024 * 1024,
    },
  },
  openfreemap: {
    id: 'openfreemap',
    name: 'OpenFreeMap',
    defaultStyleId: 'liberty',
    styles: [
      {
        id: 'liberty',
        name: 'Liberty',
        styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
        attribution: '© OpenStreetMap contributors',
      },
    ],
    defaultDemSource: PUBLIC_DEM_SOURCES.awsTerrarium ?? null,
    caching: {
      enabled: true,
      ttlDays: 30,
      maxCacheSizeBytes: 500 * 1024 * 1024,
    },
  },
  custom: {
    id: 'custom',
    name: 'Custom',
    defaultStyleId: 'custom-style',
    styles: [
      {
        id: 'custom-style',
        name: 'Custom Style',
        styleUrl: undefined,
        attribution: 'Custom Map',
      },
    ],
    defaultDemSource: null,
    caching: {
      enabled: true,
      ttlDays: 60,
      maxCacheSizeBytes: 1024 * 1024 * 1024,
    },
  },
};

export function resolveMapStyle(
  providerId: MapProviderId = 'google_roadmap',
  styleId?: string,
  customStyleUrl?: string,
  isDark: boolean = true
): { style: string | Record<string, unknown>; attribution: string } {
  if (providerId === 'custom' && customStyleUrl) {
    return {
      style: customStyleUrl,
      attribution: 'Custom Map',
    };
  }

  // If dark mode is active and user has default roadmap, use google_dark or google_satellite
  const actualProviderId: MapProviderId =
    providerId === 'google_roadmap' && isDark ? 'google_dark' : providerId;

  const provider = MAP_PROVIDERS[actualProviderId] ?? MAP_PROVIDERS.google_roadmap;
  const targetStyle =
    provider.styles.find((s) => s.id === styleId) ??
    provider.styles[0];

  if (!targetStyle) {
    return {
      style: MAP_PROVIDERS.google_roadmap.styles[0]!.styleJson!,
      attribution: '© Google Maps',
    };
  }

  return {
    style: targetStyle.styleJson ?? targetStyle.styleUrl ?? MAP_PROVIDERS.google_roadmap.styles[0]!.styleJson!,
    attribution: targetStyle.attribution,
  };
}
