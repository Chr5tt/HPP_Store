import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../app';
import { rp } from '../format';
import { t } from '../i18n';

const compact = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace('.', ',') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(Math.round(n)));

/** Grafik batang. Dua deret = omzet (batang lebar) dan laba (batang hijau di depannya). */
export function BarChart({ series, labels, height = 190 }: { series: number[][]; labels: string[]; height?: number }) {
  const C = useTheme();
  const [w, setW] = useState(0);
  const n = labels.length;
  const max = Math.max(1, ...series.flat());
  const padL = 44, padB = 24, padT = 10;
  const plotH = height - padB - padT;
  const slot = n ? (w - padL) / n : 0;
  const barW = Math.max(3, Math.min(26, slot * 0.62));
  const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor((w - padL) / 44))));
  const ticks = [0, 0.5, 1];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 && n > 0 ? (
        <Svg width={w} height={height}>
          {ticks.map((f) => {
            const y = padT + plotH * (1 - f);
            return (
              <G key={f}>
                <Line x1={padL} x2={w} y1={y} y2={y} stroke={C.line} strokeWidth={1} />
                <SvgText x={padL - 6} y={y + 4} fontSize={10} fill={C.muted} textAnchor="end">{compact(max * f)}</SvgText>
              </G>
            );
          })}
          {labels.map((lb, i) => {
            const cx = padL + slot * i + slot / 2;
            const h0 = (series[0][i] / max) * plotH;
            const h1 = series[1] ? (series[1][i] / max) * plotH : 0;
            return (
              <G key={i}>
                <Rect x={cx - barW / 2} y={padT + plotH - h0} width={barW} height={Math.max(h0, series[0][i] > 0 ? 2 : 0)} rx={4} fill={series[1] ? C.barMid : C.green} />
                {series[1] ? <Rect x={cx - barW / 4} y={padT + plotH - h1} width={barW / 2} height={Math.max(h1, series[1][i] > 0 ? 2 : 0)} rx={3} fill={C.green} /> : null}
                {i % step === 0 ? <SvgText x={cx} y={height - 6} fontSize={10} fill={C.muted} textAnchor="middle">{lb}</SvgText> : null}
              </G>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}

/** Donat: laba vs HPP, dengan teks di tengah. */
export function Donut({ values, colors, title, value, sub }: { values: number[]; colors: string[]; title: string; value: string; sub: string }) {
  const C = useTheme();
  const size = 180, stroke = 22, r = (size - stroke) / 2, circ = 2 * Math.PI * r;
  const total = values.reduce((a, b) => a + b, 0);
  let offset = 0;
  return (
    <View style={{ alignItems: 'center', marginVertical: 8 }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth={stroke} fill="none" />
            {total > 0 ? values.map((v, i) => {
              const len = (v / total) * circ;
              const el = <Circle key={i} cx={size / 2} cy={size / 2} r={r} stroke={colors[i]} strokeWidth={stroke} fill="none" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-offset} strokeLinecap="butt" />;
              offset += len;
              return el;
            }) : null}
          </G>
        </Svg>
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' } as any}>
          <Text style={{ color: C.muted, fontSize: 12 }}>{t(title)}</Text>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
          <Text style={{ color: C.green, fontSize: 13, fontWeight: '700' }}>{sub}</Text>
        </View>
      </View>
    </View>
  );
}

export const LegendRow = ({ color, label, value }: { color: string; label: string; value: number }) => {
  const C = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
      <Text style={{ flex: 1, marginLeft: 10, color: C.muted, fontSize: 15 }}>{t(label)}</Text>
      <Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>{rp(value)}</Text>
    </View>
  );
};
