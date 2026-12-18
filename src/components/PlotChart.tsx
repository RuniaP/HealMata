import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

type Point = { x: number; y: number } | null;
export type PlotSeries = { points: Point[]; hollow?: boolean; color?: string };
type Props = { series: PlotSeries[]; yMin: number; yMax: number; ticks: number[]; xLabels: [string, string]; unit?: string; connect?: boolean; height?: number };

const BROWN = '#9A6B2F';
const DOT = 10;

/** Biểu đồ điểm/đường: trục dọc có vạch chia, trục ngang theo thời gian (x từ 0 đến 1). Không cần thư viện vẽ. */
export function PlotChart({ series, yMin, yMax, ticks, xLabels, unit, connect = false, height = 150 }: Props) {
  const [width, setWidth] = useState(0);
  const top = (y: number) => (1 - (y - yMin) / Math.max(yMax - yMin, 1e-9)) * height;
  return (
    <View>
      {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      <View style={styles.row}>
        <View style={[styles.axis, { height }]}>
          {ticks.map((t) => (
            <Text key={t} style={[styles.tick, { top: top(t) - 8 }]}>{Math.round(t)}</Text>
          ))}
        </View>
        <View style={[styles.plot, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {ticks.map((t) => <View key={t} style={[styles.grid, { top: top(t) }]} />)}
          {series.map((s, si) => {
            const color = s.color ?? (si === 0 ? colors.primary : BROWN);
            const pts = s.points;
            return (
              <React.Fragment key={si}>
                {connect
                  ? pts.slice(1).map((p, i) => {
                      const a = pts[i];
                      if (!a || !p) return null;
                      const [x1, y1, x2, y2] = [a.x * width, top(a.y), p.x * width, top(p.y)];
                      const len = Math.hypot(x2 - x1, y2 - y1);
                      return <View key={`l${i}`} style={{ position: 'absolute', left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, height: 2, backgroundColor: color, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }} />;
                    })
                  : null}
                {pts.map((p, i) =>
                  p ? (
                    <View
                      key={`d${i}`}
                      style={[styles.dot, { left: p.x * width - DOT / 2, top: top(p.y) - DOT / 2 }, s.hollow ? { borderColor: color, backgroundColor: colors.surface } : { backgroundColor: color, borderColor: color }]}
                    />
                  ) : null,
                )}
              </React.Fragment>
            );
          })}
        </View>
      </View>
      <View style={styles.xRow}>
        <Text style={styles.xLabel}>{xLabels[0]}</Text>
        <Text style={styles.xLabel}>{xLabels[1]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  unit: { ...typography.caption, color: colors.textSecondary, marginLeft: 40, marginBottom: 2 },
  row: { flexDirection: 'row' },
  axis: { width: 40 },
  tick: { position: 'absolute', left: 0, width: 32, textAlign: 'right', ...typography.caption, color: colors.textSecondary },
  plot: { flex: 1, marginLeft: 8 },
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.divider },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
  xRow: { flexDirection: 'row', justifyContent: 'space-between', marginLeft: 48, marginTop: spacing.xs },
  xLabel: { ...typography.caption, color: colors.textSecondary },
});
