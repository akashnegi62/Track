import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Circle,
} from 'react-native-svg';
import { ReplayDataset } from '../services/replay/replayEngine';
import { Typography } from '../theme/typography';

export interface ElevationProfileChartProps {
  dataset: ReplayDataset;
  progress: number; // 0 to 1
  onSeek: (progress: number) => void;
  height?: number;
}

export const ElevationProfileChart: React.FC<ElevationProfileChartProps> = ({
  dataset,
  progress,
  onSeek,
  height = 90,
}) => {
  const [chartWidth, setChartWidth] = useState<number>(300);
  const chartWidthRef = useRef<number>(300);
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0) {
      chartWidthRef.current = width;
      setChartWidth(width);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const nativeEvt = evt.nativeEvent as any;
        const x = nativeEvt.locationX ?? nativeEvt.offsetX ?? 0;
        const w = chartWidthRef.current;
        if (w > 0) {
          onSeekRef.current(Math.max(0, Math.min(1, x / w)));
        }
      },
      onPanResponderMove: (evt) => {
        const nativeEvt = evt.nativeEvent as any;
        const x = nativeEvt.locationX ?? nativeEvt.offsetX ?? 0;
        const w = chartWidthRef.current;
        if (w > 0) {
          onSeekRef.current(Math.max(0, Math.min(1, x / w)));
        }
      },
    })
  ).current;

  const profile = dataset.elevationProfile;
  if (!profile || profile.length < 2) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.emptyText}>Elevation data unavailable</Text>
      </View>
    );
  }

  const paddingY = 10;
  const usableHeight = height - paddingY * 2;
  const minAlt = dataset.minAltitude;
  const maxAlt = dataset.maxAltitude;
  const altSpan = Math.max(10, maxAlt - minAlt);

  const points = profile.map((p, i) => {
    const x = (i / (profile.length - 1)) * chartWidth;
    const normAlt = (p.altitude - minAlt) / altSpan;
    const y = height - paddingY - normAlt * usableHeight;
    return { x, y, alt: p.altitude };
  });

  let linePath = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let i = 1; i < points.length; i++) {
    linePath += ` L ${points[i]!.x} ${points[i]!.y}`;
  }

  const fillPath = `${linePath} L ${chartWidth} ${height} L 0 ${height} Z`;

  // Scrubber position
  const scrubberX = Math.max(0, Math.min(chartWidth, progress * chartWidth));
  const activePointIdx = Math.min(
    points.length - 1,
    Math.max(0, Math.round(progress * (points.length - 1)))
  );
  const currentAlt = points[activePointIdx]?.alt ?? minAlt;
  const scrubberY = points[activePointIdx]?.y ?? height / 2;

  return (
    <View
      onLayout={handleLayout}
      style={[styles.container, { height }]}
      {...panResponder.panHandlers}
    >
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id="eleGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E6FE55" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#E6FE55" stopOpacity="0.0" />
          </LinearGradient>
        </Defs>

        {/* Shaded Area */}
        <Path d={fillPath} fill="url(#eleGrad)" />

        {/* Outline Curve */}
        <Path d={linePath} stroke="#E6FE55" strokeWidth="2.5" fill="none" />

        {/* Scrubber Line */}
        <Line
          x1={scrubberX}
          y1={0}
          x2={scrubberX}
          y2={height}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Scrubber Dot */}
        <Circle cx={scrubberX} cy={scrubberY} r={5} fill="#FFFFFF" />
        <Circle cx={scrubberX} cy={scrubberY} r={8} stroke="#E6FE55" strokeWidth="2" fill="none" />
      </Svg>

      {/* Floating Scrubber Metric Tag */}
      <View style={[styles.scrubberTag, { left: Math.max(8, Math.min(chartWidth - 75, scrubberX - 35)) }]}>
        <Text style={styles.scrubberText}>{currentAlt} m</Text>
      </View>

      {/* Elevation Legend Bounds */}
      <View style={styles.legendRow}>
        <Text style={styles.legendText}>Min {minAlt} m</Text>
        <Text style={styles.legendText}>Max {maxAlt} m</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    backgroundColor: 'rgba(24, 25, 29, 0.6)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  emptyText: {
    color: '#71717A',
    fontSize: 11,
    fontFamily: Typography.fontSansMedium,
    textAlign: 'center',
    marginTop: 35,
  },
  scrubberTag: {
    position: 'absolute',
    top: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#111214',
    borderWidth: 1,
    borderColor: '#E6FE55',
  },
  scrubberText: {
    fontSize: 10,
    fontFamily: Typography.fontMonoBold,
    color: '#E6FE55',
  },
  legendRow: {
    position: 'absolute',
    bottom: 4,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    pointerEvents: 'none',
  },
  legendText: {
    fontSize: 9,
    fontFamily: Typography.fontSansMedium,
    color: 'rgba(255, 255, 255, 0.4)',
  },
});
