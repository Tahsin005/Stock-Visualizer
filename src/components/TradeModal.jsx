import { useEffect, useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';

const EMPTY_TRADE = () => ({
  date: new Date().toISOString().split('T')[0],
  trade_code: '',
  high: '',
  low: '',
  open: '',
  close: '',
  volume: '',
});

export default function TradeModal({
  isOpen,
  mode = 'add',
  initialTrade = null,
  defaultTradeCode = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_TRADE());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (mode === 'edit' && initialTrade) {
      setForm({
        id: initialTrade.id,
        date: initialTrade.date ?? '',
        trade_code: initialTrade.trade_code ?? '',
        high: initialTrade.high ?? '',
        low: initialTrade.low ?? '',
        open: initialTrade.open ?? '',
        close: initialTrade.close ?? '',
        volume: String(initialTrade.volume ?? ''),
      });
    } else {
      setForm({
        ...EMPTY_TRADE(),
        trade_code: defaultTradeCode || '',
      });
    }
  }, [isOpen, mode, initialTrade, defaultTradeCode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const tradeCode = form.trade_code.trim();
    if (!tradeCode || !form.date) {
      setError('Trade code and date are required.');
      return;
    }

    const numericVolume = parseInt(String(form.volume || '0').replace(/,/g, ''), 10);
    if (Number.isNaN(numericVolume) || numericVolume < 0) {
      setError('Volume must be a non-negative whole number.');
      return;
    }

    const payload = {
      ...(mode === 'edit' ? { id: form.id } : {}),
      date: form.date,
      trade_code: tradeCode,
      high: parseFloat(form.high || 0),
      low: parseFloat(form.low || 0),
      open: parseFloat(form.open || 0),
      close: parseFloat(form.close || 0),
      volume: numericVolume,
    };

    if ([payload.high, payload.low, payload.open, payload.close].some((n) => Number.isNaN(n))) {
      setError('Open, close, high, and low must be valid numbers.');
      return;
    }

    onSubmit(payload);
  };

  const inputClass =
    'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50 disabled:text-slate-500 transition-colors';

  const labelClass = 'mb-1.5 block text-xs font-medium text-slate-700';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trade-modal-title"
        >
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => !isSubmitting && onClose()}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />

          <Motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 id="trade-modal-title" className="text-base font-semibold text-slate-900">
                  {mode === 'edit' ? 'Edit trade' : 'Add trade'}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {mode === 'edit'
                    ? 'Update OHLC prices and volume for this entry.'
                    : 'Record a new daily price and volume entry.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Close modal"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="trade_code" className={labelClass}>
                    Trade code
                  </label>
                  <input
                    id="trade_code"
                    type="text"
                    name="trade_code"
                    value={form.trade_code}
                    onChange={handleChange}
                    placeholder="e.g. 1JANATAMF"
                    className={inputClass}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="date" className={labelClass}>
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    className={`${inputClass} tabular-nums`}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="open" className={labelClass}>
                    Open
                  </label>
                  <input
                    id="open"
                    type="number"
                    name="open"
                    value={form.open}
                    onChange={handleChange}
                    step="0.01"
                    placeholder="0.00"
                    className={`${inputClass} tabular-nums`}
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label htmlFor="close" className={labelClass}>
                    Close
                  </label>
                  <input
                    id="close"
                    type="number"
                    name="close"
                    value={form.close}
                    onChange={handleChange}
                    step="0.01"
                    placeholder="0.00"
                    className={`${inputClass} tabular-nums`}
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="high" className={labelClass}>
                    High
                  </label>
                  <input
                    id="high"
                    type="number"
                    name="high"
                    value={form.high}
                    onChange={handleChange}
                    step="0.01"
                    placeholder="0.00"
                    className={`${inputClass} tabular-nums`}
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label htmlFor="low" className={labelClass}>
                    Low
                  </label>
                  <input
                    id="low"
                    type="number"
                    name="low"
                    value={form.low}
                    onChange={handleChange}
                    step="0.01"
                    placeholder="0.00"
                    className={`${inputClass} tabular-nums`}
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="volume" className={labelClass}>
                  Volume
                </label>
                <input
                  id="volume"
                  type="text"
                  name="volume"
                  value={form.volume}
                  onChange={handleChange}
                  placeholder="e.g. 2,285,416"
                  className={`${inputClass} tabular-nums`}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="h-11 rounded-lg px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Saving...
                    </>
                  ) : mode === 'edit' ? (
                    'Save changes'
                  ) : (
                    'Add trade'
                  )}
                </button>
              </div>
            </form>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
