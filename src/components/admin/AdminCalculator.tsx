import { useState } from 'react';
import { Delete, History, Trash2 } from 'lucide-react';
import { formatTaka, safeEvaluateExpression } from '../../utils/storeMath';

interface CalcHistoryEntry {
  expr: string;
  result: string;
}

const KEY_ROWS = [
  ['C', '(', ')', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '%', '='],
];

export function AdminCalculator() {
  const [expression, setExpression] = useState('');
  const [displayResult, setDisplayResult] = useState('0');
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);

  // Quick profit / discount helper state
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [discPct, setDiscPct] = useState('');

  const handlePress = (key: string) => {
    setErrorMsg('');
    if (key === 'C') {
      setExpression('');
      setDisplayResult('0');
      return;
    }
    if (key === '=') {
      const target = expression || displayResult;
      const evaluated = safeEvaluateExpression(target);
      if (!evaluated.ok) {
        setErrorMsg(evaluated.error);
        return;
      }
      const formatted = String(evaluated.value);
      setHistory((prev) => [{ expr: target, result: formatted }, ...prev].slice(0, 12));
      setDisplayResult(formatted);
      setExpression(formatted);
      return;
    }
    setExpression((prev) => prev + key);
  };

  const costNum = parseFloat(costPrice) || 0;
  const sellNum = parseFloat(sellPrice) || 0;
  const discNum = parseFloat(discPct) || 0;
  const profit = sellNum - costNum;
  const marginPct = costNum > 0 ? (profit / costNum) * 100 : 0;
  const discountedSell = sellNum > 0 ? sellNum * (1 - Math.min(100, Math.max(0, discNum)) / 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Main Calculator */}
      <section className="lg:col-span-3 bg-white border border-[#e5e5e5] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[#0a0a0a]">অ্যাডমিন ক্যালকুলেটর</h2>
          <span className="text-xs text-[#525252]">শুধুমাত্র অ্যাডমিনের জন্য</span>
        </div>

        {/* Display */}
        <div className="bg-[#f4f4f5] border border-[#e5e5e5] rounded-xl p-4 mb-4">
          <input
            type="text"
            aria-label="হিসাবের ইনপুট"
            value={expression}
            onChange={(e) => {
              setExpression(e.target.value);
              setErrorMsg('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handlePress('=');
              }
            }}
            placeholder="যেমন: 125 * 4"
            className="w-full bg-transparent text-right font-mono text-sm text-[#525252] focus:outline-none"
          />
          <div
            data-testid="calc-result"
            className="mt-1 text-right font-mono text-3xl font-bold text-[#0a0a0a] tabular-nums overflow-x-auto"
          >
            {errorMsg ? <span className="text-lg text-[#b91c1c]">{errorMsg}</span> : displayResult}
          </div>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-2.5">
          {KEY_ROWS.flat().map((key) => {
            const isOp = ['÷', '×', '−', '+'].includes(key);
            const isEq = key === '=';
            const isClear = key === 'C';
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePress(key)}
                className={`h-12 rounded-lg font-mono text-lg font-semibold transition-colors ${
                  isEq
                    ? 'bg-[#0a0a0a] hover:bg-[#262626] text-white'
                    : isOp
                      ? 'bg-[#f4f4f5] hover:bg-[#e5e5e5] text-[#0a0a0a] border border-[#bbf7d0]'
                      : isClear
                        ? 'bg-[#fef2f2] hover:bg-[#fee2e2] text-[#b91c1c] border border-[#fecaca]'
                        : 'bg-[#fafafa] hover:bg-[#ebeeec] text-[#0a0a0a] border border-[#e5e5e5]'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setExpression((prev) => prev.slice(0, -1))}
          className="mt-2.5 w-full py-2 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#525252] bg-[#fafafa] hover:bg-[#ebeeec] border border-[#e5e5e5] rounded-lg"
        >
          <Delete className="w-4 h-4" />
          একটি সংখ্যা মুছুন (Backspace)
        </button>
      </section>

      {/* Side Profit/Discount Helper + History */}
      <div className="lg:col-span-2 space-y-5">
        <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-3">
          <h3 className="text-base font-bold text-[#0a0a0a]">লাভ ও ডিসকাউন্ট হিসাব</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="calc-cost" className="block text-xs font-medium text-[#525252] mb-1">
                কেনা দাম (৳)
              </label>
              <input
                id="calc-cost"
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
              />
            </div>
            <div>
              <label htmlFor="calc-sell" className="block text-xs font-medium text-[#525252] mb-1">
                বিক্রয় দাম (৳)
              </label>
              <input
                id="calc-sell"
                type="number"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="calc-disc" className="block text-xs font-medium text-[#525252] mb-1">
              ছাড়ের হার (%)
            </label>
            <input
              id="calc-disc"
              type="number"
              value={discPct}
              onChange={(e) => setDiscPct(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>

          <div className="pt-2 border-t border-[#e5e5e5] space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#525252]">মোট লাভ / ক্ষতি</span>
              <span className={`font-bold ${profit >= 0 ? 'text-[#0a0a0a]' : 'text-[#b91c1c]'}`}>
                {formatTaka(profit)} ({marginPct.toFixed(1)}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525252]">ছাড়ের পর দাম</span>
              <span className="font-bold text-[#0a0a0a]">{formatTaka(discountedSell)}</span>
            </div>
          </div>
        </section>

        <section className="bg-white border border-[#e5e5e5] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0a0a0a] inline-flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#0a0a0a]" />
              সাম্প্রতিক হিসাব
            </h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-xs text-[#737373] hover:text-[#b91c1c] inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> মুছুন
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#525252]">এখনো কোনো হিসাব সংরক্ষিত নেই।</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {history.map((h, i) => (
                <button
                  key={`${h.expr}-${i}`}
                  type="button"
                  onClick={() => {
                    setExpression(h.result);
                    setDisplayResult(h.result);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#fafafa] hover:bg-[#f4f4f5] flex justify-between text-xs font-mono"
                >
                  <span className="text-[#525252] truncate">{h.expr}</span>
                  <span className="font-bold text-[#0a0a0a] shrink-0">= {h.result}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
