import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  formatCompactVolume,
  formatFullDate,
  formatPrice,
  formatShortDate,
  formatVolume,
} from '../utils/format';

function ChartTooltip({ active, payload, label, mode }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-lg">
      <p className="mb-1.5 text-xs font-medium text-slate-500">{formatFullDate(label)}</p>
      {mode === 'price-volume' ? (
        <div className="space-y-1 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              Close
            </span>
            <span className="font-semibold text-slate-900">{formatPrice(row.close)}</span>
          </div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-sm bg-slate-300" />
              Volume
            </span>
            <span className="font-medium text-slate-700">{formatVolume(row.volume)}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-1 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              High
            </span>
            <span className="font-medium text-slate-900">{formatPrice(row.high)}</span>
          </div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              Close
            </span>
            <span className="font-semibold text-slate-900">{formatPrice(row.close)}</span>
          </div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Low
            </span>
            <span className="font-medium text-slate-900">{formatPrice(row.low)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="flex h-[280px] w-full items-center justify-center rounded-lg bg-slate-50">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
        Loading chart...
      </div>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[280px] w-full items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">
      No data points for this range.
    </div>
  );
}

export default function TradeCharts({ data, isLoading, selectedTrade }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Price &amp; volume</h2>
            <p className="text-xs text-slate-500">
              {selectedTrade ? `${selectedTrade} closing price vs. traded volume` : 'Select a trade code'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              Close
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-slate-300" />
              Volume
            </span>
          </div>
        </div>

        {isLoading ? (
          <ChartSkeleton />
        ) : data.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  minTickGap={32}
                />
                <YAxis
                  yAxisId="left"
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => formatPrice(v)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={formatCompactVolume}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip content={<ChartTooltip mode="price-volume" />} />
                <Bar
                  yAxisId="right"
                  dataKey="volume"
                  fill="#CBD5E1"
                  radius={[2, 2, 0, 0]}
                  maxBarSize={14}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="close"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#0F172A', stroke: '#fff', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>


      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Intraday range</h2>
            <p className="text-xs text-slate-500">
              {selectedTrade ? `${selectedTrade} daily high, close, and low` : 'Select a trade code'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              Close
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Low
            </span>
          </div>
        </div>

        {isLoading ? (
          <ChartSkeleton />
        ) : data.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="highFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  minTickGap={32}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => formatPrice(v)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                />
                <Tooltip content={<ChartTooltip mode="range" />} />
                <Area
                  type="monotone"
                  dataKey="high"
                  stroke="#059669"
                  strokeWidth={1.5}
                  fill="url(#highFill)"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="close"
                  stroke="#0F172A"
                  strokeWidth={1.75}
                  fill="none"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="low"
                  stroke="#E11D48"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                  fill="none"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
