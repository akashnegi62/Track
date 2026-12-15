import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Polyline, Circle, Rect, Path } from 'react-native-svg';
import { RoutePoint } from '../types';

interface RouteThumbnailProps {
  points: RoutePoint[];
  height?: number;
  width?: number;
  isDark?: boolean;
}

export const RouteThumbnail: React.FC<RouteThumbnailProps> = ({
  points,
  height = 140,
  width = 280,
  isDark = true,
}) => {
  const pointsString = useMemo(() => {
    if (!points || points.length < 2) return '';
    const padding = 16;
    const w = width - padding * 2;
    const h = height - padding * 2;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    return points
      .map((p) => {
        const x = padding + ((p.x - minX) / spanX) * w;
        const y = padding + ((p.y - minY) / spanY) * h;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [points, width, height]);

  const mapBg = isDark ? '#18191D' : '#F4F5F7';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)';

  return (
    <View style={[styles.container, { height, backgroundColor: mapBg }]}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x="0" y="0" width={width} height={height} fill={mapBg} />
        {/* Subtle grid lines */}
        <Path
          d={`M0,${height * 0.33} L${width},${height * 0.33} M0,${height * 0.66} L${width},${height * 0.66} M${width * 0.33},0 L${width * 0.33},${height} M${width * 0.66},0 L${width * 0.66},${height}`}
          stroke={gridColor}
          strokeWidth="1"
        />

        {/* Route glow & line */}
        {Boolean(pointsString) && (
          <>
            <Polyline
              points={pointsString}
              fill="none"
              stroke="#E6FE55"
              strokeWidth="6"
              strokeOpacity="0.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Polyline
              points={pointsString}
              fill="none"
              stroke="#E6FE55"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
});
