import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import TradeCharts from './components/TradeCharts';
import TradeModal from './components/TradeModal';
import TradeTable from './components/TradeTable';
import { formatFullDate, formatPrice, formatVolume, toNumber } from './utils/format';

const API_URL = import.meta.env.VITE_API_URL.replace(/\/?$/, '/');
const PAGE_SIZE = 20;

const TIME_RANGES = [
  { id: 'month', label: '1M' },
  { id: 'quarter', label: '3M' },
  { id: 'year', label: '1Y' },
  { id: 'all', label: 'All' },
];

function normalizeSeries(items) {
  return [...items]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((t) => ({
      ...t,
      open: toNumber(t.open),
      close: toNumber(t.close),
      high: toNumber(t.high),
      low: toNumber(t.low),
      volume: toNumber(t.volume),
    }));
}

export default function App() {
  const [tradeCodes, setTradeCodes] = useState([]);
  const [selectedTrade, setSelectedTrade] = useState('');
  const [timeRange, setTimeRange] = useState('all');
  const [tableScope, setTableScope] = useState('selected');

  const [selectedSeries, setSelectedSeries] = useState([]);
  const [isSeriesLoading, setIsSeriesLoading] = useState(true);

  const [tableTrades, setTableTrades] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [nextPageUrl, setNextPageUrl] = useState(null);
  const [isTableLoading, setIsTableLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [isInitializing, setIsInitializing] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [modalState, setModalState] = useState({ isOpen: false, mode: 'add', trade: null });
  const [toast, setToast] = useState(null);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  };

  const fetchTickers = useCallback(async () => {
    setIsInitializing(true);
    setFetchError('');
    try {
      const response = await axios.get(`${API_URL}tickers/`);
      const codes = Array.isArray(response.data) ? response.data : [];
      setTradeCodes(codes);
      if (codes.length > 0) {
        setSelectedTrade((prev) => (prev && codes.includes(prev) ? prev : codes[0]));
      } else {
        setIsSeriesLoading(false);
        setIsTableLoading(false);
      }
    } catch (error) {
      setFetchError(error?.message || 'Unable to load tickers from the API.');
      setIsSeriesLoading(false);
      setIsTableLoading(false);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  const fetchSeries = useCallback(async (ticker) => {
    if (!ticker) return;
    setIsSeriesLoading(true);
    try {
      const response = await axios.get(`${API_URL}series/`, {
        params: { trade_code: ticker },
      });
      setSelectedSeries(normalizeSeries(Array.isArray(response.data) ? response.data : []));
    } catch (error) {
      setFetchError(error?.message || `Unable to load chart data for ${ticker}.`);
    } finally {
      setIsSeriesLoading(false);
    }
  }, []);

  const fetchTradesPage = useCallback(async ({ scope, ticker }) => {
    setIsTableLoading(true);
    setFetchError('');
    try {
      const params = { page: 1, page_size: PAGE_SIZE };
      if (scope === 'selected' && ticker) {
        params.trade_code = ticker;
      }
      const response = await axios.get(API_URL, { params });
      const data = response.data;
      if (data && Array.isArray(data.results)) {
        setTableTrades(data.results);
        setTotalCount(data.count ?? data.results.length);
        setNextPageUrl(data.next ?? null);
      } else {
        const list = Array.isArray(data) ? data : [];
        setTableTrades(list);
        setTotalCount(list.length);
        setNextPageUrl(null);
      }
    } catch (error) {
      setFetchError(error?.message || 'Unable to load trades from the API.');
    } finally {
      setIsTableLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickers();
  }, [fetchTickers]);

  useEffect(() => {
    if (selectedTrade) {
      fetchSeries(selectedTrade);
    }
  }, [selectedTrade, fetchSeries]);

  useEffect(() => {
    if (isInitializing) return;
    if (tableScope === 'selected' && !selectedTrade) return;
    fetchTradesPage({ scope: tableScope, ticker: selectedTrade });
  }, [isInitializing, tableScope, selectedTrade, fetchTradesPage]);

  const handleLoadMore = async () => {
    if (!nextPageUrl || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const response = await axios.get(nextPageUrl);
      const data = response.data;
      if (data && Array.isArray(data.results)) {
        setTableTrades((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const uniqueNew = data.results.filter((item) => !seen.has(item.id));
          return [...prev, ...uniqueNew];
        });
        setTotalCount(data.count ?? totalCount);
        setNextPageUrl(data.next ?? null);
      }
    } catch (error) {
      showToast(error?.message || 'Failed to load more trades.', 'error');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const filteredChartData = useMemo(() => {
    if (timeRange === 'all' || selectedSeries.length === 0) return selectedSeries;

    const latestDateStr = selectedSeries[selectedSeries.length - 1].date;
    const cutoff = new Date(`${latestDateStr}T00:00:00`);

    if (timeRange === 'month') cutoff.setMonth(cutoff.getMonth() - 1);
    else if (timeRange === 'quarter') cutoff.setMonth(cutoff.getMonth() - 3);
    else if (timeRange === 'year') cutoff.setFullYear(cutoff.getFullYear() - 1);

    return selectedSeries.filter((item) => new Date(`${item.date}T00:00:00`) >= cutoff);
  }, [selectedSeries, timeRange]);

  const metrics = useMemo(() => {
    if (filteredChartData.length === 0) return null;
    const latest = filteredChartData[filteredChartData.length - 1];
    const previous =
      filteredChartData.length > 1 ? filteredChartData[filteredChartData.length - 2] : null;
    const refPrice = previous ? previous.close : latest.open;
    const delta = latest.close - refPrice;
    const deltaPct = refPrice ? (delta / refPrice) * 100 : 0;

    let rangeHigh = -Infinity;
    let rangeLow = Infinity;
    for (const item of filteredChartData) {
      if (item.high > rangeHigh) rangeHigh = item.high;
      if (item.low < rangeLow) rangeLow = item.low;
    }

    return {
      latestClose: latest.close,
      latestDate: latest.date,
      latestVolume: latest.volume,
      delta,
      deltaPct,
      rangeHigh,
      rangeLow,
    };
  }, [filteredChartData]);

  const handleOpenAdd = () => {
    setModalState({ isOpen: true, mode: 'add', trade: null });
  };

  const handleOpenEdit = (trade) => {
    setModalState({ isOpen: true, mode: 'edit', trade });
  };

  const handleCloseModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSaveTrade = async (payload) => {
    setIsSubmitting(true);
    try {
      if (modalState.mode === 'edit') {
        const response = await axios.put(`${API_URL}${payload.id}/`, payload);
        const saved = response.data || payload;
        setTableTrades((prev) => prev.map((t) => (t.id === payload.id ? saved : t)));
        if (saved.trade_code === selectedTrade || modalState.trade?.trade_code === selectedTrade) {
          fetchSeries(selectedTrade);
        }
        if (!tradeCodes.includes(saved.trade_code)) {
          setTradeCodes((prev) => [...prev, saved.trade_code].sort());
        }
        showToast(`Updated ${saved.trade_code} (${saved.date}).`);
      } else {
        const response = await axios.post(API_URL, payload);
        const added = response.data;
        if (!tradeCodes.includes(added.trade_code)) {
          setTradeCodes((prev) => [...prev, added.trade_code].sort());
        }
        if (added.trade_code === selectedTrade) {
          fetchSeries(selectedTrade);
          fetchTradesPage({ scope: tableScope, ticker: selectedTrade });
        } else {
          setSelectedTrade(added.trade_code);
        }
        showToast(`Added ${added.trade_code} (${added.date}).`);
      }
      handleCloseModal();
    } catch (error) {
      showToast(error?.message || 'Failed to save trade.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTrade = async (id) => {
    setIsSubmitting(true);
    try {
      const removed = tableTrades.find((t) => t.id === id);
      await axios.delete(`${API_URL}${id}/`);
      setTableTrades((prev) => prev.filter((t) => t.id !== id));
      setTotalCount((prev) => Math.max(0, prev - 1));
      if (!removed || removed.trade_code === selectedTrade) {
        fetchSeries(selectedTrade);
      }
      showToast('Trade deleted.');
    } catch (error) {
      showToast(error?.message || 'Failed to delete trade.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = () => {
    if (tradeCodes.length === 0) {
      fetchTickers();
    } else {
      fetchSeries(selectedTrade);
      fetchTradesPage({ scope: tableScope, ticker: selectedTrade });
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Stock Visualizer
              </h1>
              <p className="text-xs text-slate-500 tabular-nums">
                {isInitializing
                  ? 'Loading tickers...'
                  : `${tradeCodes.length.toLocaleString()} tickers available`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label htmlFor="ticker-select" className="sr-only">
                Select ticker
              </label>
              <select
                id="ticker-select"
                value={selectedTrade}
                onChange={(e) => setSelectedTrade(e.target.value)}
                disabled={isInitializing || tradeCodes.length === 0}
                className="h-10 min-w-[160px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50 disabled:text-slate-400"
              >
                {tradeCodes.length === 0 ? (
                  <option value="">No tickers</option>
                ) : (
                  tradeCodes.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              {TIME_RANGES.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setTimeRange(range.id)}
                  className={`h-full rounded-md px-3 transition-colors ${
                    timeRange === range.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenAdd}
              disabled={isInitializing || isSubmitting}
              className="inline-flex h-10 items-center rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              Add trade
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {fetchError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/60"
            >
              Retry
            </button>
          </div>
        )}

        <Motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Latest close</p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics ? formatPrice(metrics.latestClose) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {metrics ? formatFullDate(metrics.latestDate) : 'No date'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Session change</p>
            <p
              className={`mt-1 text-xl font-semibold tracking-tight tabular-nums ${
                !metrics || metrics.delta === 0
                  ? 'text-slate-900'
                  : metrics.delta > 0
                  ? 'text-emerald-700'
                  : 'text-rose-600'
              }`}
            >
              {metrics
                ? `${metrics.delta >= 0 ? '+' : ''}${formatPrice(metrics.delta)}`
                : '—'}
            </p>
            <p
              className={`mt-0.5 text-xs tabular-nums ${
                !metrics || metrics.delta === 0
                  ? 'text-slate-400'
                  : metrics.delta > 0
                  ? 'text-emerald-700/80'
                  : 'text-rose-600/80'
              }`}
            >
              {metrics
                ? `${metrics.deltaPct >= 0 ? '+' : ''}${metrics.deltaPct.toFixed(2)}%`
                : '0.00%'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Range high</p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics ? formatPrice(metrics.rangeHigh) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {TIME_RANGES.find((r) => r.id === timeRange)?.label} peak
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Range low</p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics ? formatPrice(metrics.rangeLow) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {TIME_RANGES.find((r) => r.id === timeRange)?.label} floor
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1">
            <p className="text-xs font-medium text-slate-500">Latest volume</p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics ? formatVolume(metrics.latestVolume) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Shares traded</p>
          </div>
        </Motion.section>

        <Motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
        >
          <TradeCharts
            data={filteredChartData}
            isLoading={isSeriesLoading}
            selectedTrade={selectedTrade}
          />
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <TradeTable
            trades={tableTrades}
            totalCount={totalCount}
            isLoading={isTableLoading}
            isLoadingMore={isLoadingMore}
            isSubmitting={isSubmitting}
            hasMore={Boolean(nextPageUrl)}
            scope={tableScope}
            selectedTrade={selectedTrade}
            onScopeChange={setTableScope}
            onLoadMore={handleLoadMore}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteTrade}
          />
        </Motion.div>
      </main>

      <TradeModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialTrade={modalState.trade}
        defaultTradeCode={selectedTrade}
        isSubmitting={isSubmitting}
        onClose={handleCloseModal}
        onSubmit={handleSaveTrade}
      />

      <AnimatePresence>
        {toast && (
          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            className={`fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-sm font-medium shadow-lg ${
              toast.tone === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-slate-800 bg-slate-900 text-white'
            }`}
          >
            {toast.message}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
