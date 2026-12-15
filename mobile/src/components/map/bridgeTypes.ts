import { DemSourceConfig } from '../../services/map/mapProviders';

export type CameraMode = 'follow' | 'follow_heading' | 'free';

export interface CameraState {
  center: [number, number]; // [lng, lat]
  zoom: number;
  pitch: number;
  bearing: number;
  bounds?: [[number, number], [number, number]];
}

export type RNToWebViewMessage =
  | {
      type: 'INIT';
      payload: {
        style: string | Record<string, unknown>;
        terrain3d: boolean;
        exaggeration: number;
        demSource: DemSourceConfig | null;
        hillshade: boolean;
        buildings3d: boolean;
        cameraMode: CameraMode;
        initialCenter?: [number, number];
        initialZoom?: number;
        initialPitch?: number;
        initialBearing?: number;
      };
    }
  | {
      type: 'SET_STYLE';
      payload: {
        style: string | Record<string, unknown>;
      };
    }
  | {
      type: 'SET_TERRAIN_3D';
      payload: {
        enabled: boolean;
        exaggeration?: number;
        demSource?: DemSourceConfig | null;
      };
    }
  | {
      type: 'SET_HILLSHADE';
      payload: {
        enabled: boolean;
      };
    }
  | {
      type: 'SET_BUILDINGS_3D';
      payload: {
        enabled: boolean;
      };
    }
  | {
      type: 'SET_CAMERA';
      payload: {
        center?: [number, number];
        zoom?: number;
        pitch?: number;
        bearing?: number;
        duration?: number;
        animation?: 'fly' | 'ease' | 'jump';
      };
    }
  | {
      type: 'SET_CAMERA_FOLLOW_MODE';
      payload: {
        mode: CameraMode;
      };
    }
  | {
      type: 'SET_GOOGLE_LAYER';
      payload: {
        layerType: 'roadmap' | 'satellite' | 'terrain';
      };
    }
  | {
      type: 'RESET_NORTH';
    }
  | {
      type: 'ZOOM_IN';
    }
  | {
      type: 'ZOOM_OUT';
    }
  | {
      type: 'PITCH_TILT';
      payload?: {
        pitch?: number;
      };
    }
  | {
      type: 'FIT_BOUNDS';
      payload: {
        bounds: [[number, number], [number, number]];
        padding?: number;
      };
    }
  | {
      type: 'SET_CURRENT_LOCATION';
      payload: {
        coordinates: [number, number];
        heading?: number | null;
        accuracy?: number | null;
        altitude?: number | null;
      };
    }
  | {
      type: 'SET_ROUTE_GEOJSON';
      payload: {
        geojson: any;
        color?: string;
        width?: number;
      };
    }
  | {
      type: 'SET_REMAINING_ROUTE_GEOJSON';
      payload: {
        geojson: any;
        color?: string;
        width?: number;
      };
    }
  | {
      type: 'SET_REPLAY_FRAME';
      payload: {
        location: [number, number];
        heading?: number | null;
        traveledCoordinates: [number, number][];
        remainingCoordinates: [number, number][];
        traveledColor?: string;
        traveledWidth?: number;
        remainingColor?: string;
        remainingWidth?: number;
        smoothFollow?: boolean;
      };
    }
  | {
      type: 'SET_START_FINISH_MARKERS';
      payload: {
        start: [number, number] | null;
        finish: [number, number] | null;
      };
    };

export type WebViewToRNMessage =
  | {
      type: 'MAP_READY';
      payload: { isLoaded: boolean };
    }
  | {
      type: 'CAMERA_CHANGED';
      payload: CameraState;
    }
  | {
      type: 'CAMERA_MODE_CHANGED';
      payload: { mode: CameraMode };
    }
  | {
      type: 'MAP_ERROR';
      payload: { error: string };
    }
  | {
      type: 'LOG';
      payload: { level: 'info' | 'warn' | 'error'; message: string };
    };
