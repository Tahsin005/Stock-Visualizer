import { useState } from 'react';
import { formatPrice, formatVolume, toNumber } from '../utils/format';

export default function TradeTable({
  trades,
  totalCount,
  isLoading,
  isLoadingMore,
  isSubmitting,
  hasMore,
  scope,
  selectedTrade,
  onScopeChange,
  onLoadMore,
  onEdit,
  onDelete,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const remaining = Math.max(0, totalCount - trades.length);
  const nextBatch = Math.min(20, remaining);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Trade ledger</h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Showing {trades.length.toLocaleString()} of {totalCount.toLocaleString()} records
            {scope === 'selected' && selectedTrade ? ` for ${selectedTrade}` : ''}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => onScopeChange('selected')}
            disabled={!selectedTrade}
            className={`rounded-md px-3 py-1.5 transition-colors disabled:opacity-50 ${
              scope === 'selected'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {selectedTrade || 'Selected'}
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('all')}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              scope === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All trades
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Date</th>
              <th className="px-4 py-3">Ticker</th>
              <th className="px-4 py-3 text-right">Open</th>
              <th className="px-4 py-3 text-right">High</th>
              <th className="px-4 py-3 text-right">Low</th>
              <th className="px-4 py-3 text-right">Close</th>
              <th className="px-4 py-3 text-right">Volume</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                  <div className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
                    Loading trades...
                  </div>
                </td>
              </tr>
            ) : trades.length > 0 ? (
              trades.map((trade) => {
                const openVal = toNumber(trade.open);
                const closeVal = toNumber(trade.close);
                const isUp = closeVal >= openVal;
                const isConfirming = confirmDeleteId === trade.id;

                return (
                  <tr
                    key={trade.id}
                    className="group transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600 tabular-nums">
                      {trade.date}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {trade.trade_code}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600 tabular-nums">
                      {formatPrice(trade.open)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600 tabular-nums">
                      {formatPrice(trade.high)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600 tabular-nums">
                      {formatPrice(trade.low)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                      <span
                        className={
                          closeVal === openVal
                            ? 'text-slate-700'
                            : isUp
                            ? 'text-emerald-700'
                            : 'text-rose-600'
                        }
                      >
                        {formatPrice(trade.close)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600 tabular-nums">
                      {formatVolume(trade.volume)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDelete(trade.id);
                            }}
                            disabled={isSubmitting}
                            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isSubmitting}
                            className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(trade)}
                            disabled={isSubmitting}
                            className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(trade.id)}
                            disabled={isSubmitting}
                            className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                  No trades available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {hasMore && !isLoading && (
        <div className="border-t border-slate-100 bg-slate-50/40 px-5 py-3 text-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore || isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 transition-colors"
          >
            {isLoadingMore ? (
              <>
                <span className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
                Loading...
              </>
            ) : (
              `Load ${nextBatch} more (${remaining.toLocaleString()} remaining)`
            )}
          </button>
        </div>
      )}
    </section>
  );
}
