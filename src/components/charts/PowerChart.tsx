import { useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TelemetrySample } from '@/types';
import { formatDuration } from '@/lib/utils';

function downsample(samples: TelemetrySample[], max = 600): TelemetrySample[] {
  if (samples.length <= max) return samples;
  const step = Math.ceil(samples.length / max);
  return samples.filter((_, i) => i % step === 0 || i === samples.length - 1);
}

/** Gráfica de potencia y pulso de una sesión (Recharts). */
export function PowerChart({ samples, height = 260 }: { samples: TelemetrySample[]; height?: number }) {
  const data = useMemo(
    () =>
      downsample(samples).map(s => ({
        t: s.t,
        time: formatDuration(s.t),
        power: Math.round(s.power),
        hr: s.hr > 0 ? Math.round(s.hr) : null,
      })),
    [samples],
  );

  if (!data.length) {
    return <div className="flex h-40 items-center justify-center text-xs text-slate-500">Sin datos de telemetría.</div>;
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="powerFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1b2432" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={{ stroke: '#243041' }} minTickGap={40} />
          <YAxis yAxisId="power" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} width={44} />
          <YAxis yAxisId="hr" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} width={36} domain={[60, 200]} />
          <Tooltip
            contentStyle={{ background: '#0f141d', border: '1px solid #243041', borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: '#94a3b8' }}
            itemStyle={{ color: '#e2e8f0' }}
          />
          <Area yAxisId="power" type="monotone" dataKey="power" name="Potencia (W)" stroke="#22d3ee" strokeWidth={1.6} fill="url(#powerFill)" dot={false} />
          <Line yAxisId="hr" type="monotone" dataKey="hr" name="Pulso (bpm)" stroke="#f97316" strokeWidth={1.4} dot={false} connectNulls />
          <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} iconType="circle" iconSize={7} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
