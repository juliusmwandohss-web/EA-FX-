import { useState, useEffect, useRef } from "react";

const CURRENCIES = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸", symbol: "$" },
  { code: "KES", name: "Kenyan Shilling", flag: "🇰🇪", symbol: "KSh" },
  { code: "UGX", name: "Ugandan Shilling", flag: "🇺🇬", symbol: "USh" },
  { code: "TZS", name: "Tanzanian Shilling", flag: "🇹🇿", symbol: "TSh" },
  { code: "RWF", name: "Rwandan Franc", flag: "🇷🇼", symbol: "Fr" },
  { code: "BIF", name: "Burundian Franc", flag: "🇧🇮", symbol: "Fr" },
  { code: "ETB", name: "Ethiopian Birr", flag: "🇪🇹", symbol: "Br" },
  { code: "CDF", name: "Congolese Franc", flag: "🇨🇩", symbol: "FC" },
  { code: "SOS", name: "Somali Shilling", flag: "🇸🇴", symbol: "Sh" },
  { code: "SSP", name: "South Sudanese Pound", flag: "🇸🇸", symbol: "£" },
];

// Fallback rates relative to USD (approximate)
const FALLBACK_RATES = {
  USD: 1, KES: 129.5, UGX: 3720, TZS: 2650, RWF: 1320,
  BIF: 2870, ETB: 57.5, CDF: 2800, SOS: 571, SSP: 1300,
};

const fmt = (n, decimals = 2) =>
  n >= 1000
    ? n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : n.toFixed(decimals);

export default function App() {
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [ratesTime, setRatesTime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rateError, setRateError] = useState(false);

  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("KES");
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("converter"); // converter | bulk | history
  const [bulkAmounts, setBulkAmounts] = useState("1000\n5000\n10000\n50000\n100000");

  const printRef = useRef();

  // Fetch live rates via Claude API
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1000,
            tools: [{ type: "web_search_20250305", name: "web_search" }],
            messages: [{
              role: "user",
              content: `Search for the latest USD exchange rates for these currencies: KES (Kenyan Shilling), UGX (Ugandan Shilling), TZS (Tanzanian Shilling), RWF (Rwandan Franc), BIF (Burundian Franc), ETB (Ethiopian Birr), CDF (Congolese Franc), SOS (Somali Shilling), SSP (South Sudanese Pound). Return ONLY a JSON object with currency codes as keys and their USD rates as values (how many units per 1 USD). Example: {"KES":129.5,"UGX":3720,...}. No text before or after.`
            }],
          }),
        });
        const data = await res.json();
        const text = data.content.filter(b => b.type === "text").map(b => b.text).join("");
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          setRates({ USD: 1, ...parsed });
          setRatesTime(new Date().toLocaleTimeString());
        } else throw new Error("No JSON");
      } catch {
        setRateError(true);
        setRatesTime("fallback rates");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const convert = (amt, f, t) => {
    if (!amt || isNaN(amt)) return 0;
    const inUSD = parseFloat(amt) / rates[f];
    return inUSD * rates[t];
  };

  const result = convert(amount, from, to);

  const handleConvert = () => {
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) return;
    const entry = {
      id: Date.now(),
      from, to,
      amount: parseFloat(amount),
      result,
      time: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
    };
    setHistory(h => [entry, ...h].slice(0, 50));
  };

  const swap = () => { setFrom(to); setTo(from); };

  const bulkResults = bulkAmounts
    .split("\n")
    .map(l => l.trim())
    .filter(l => l && !isNaN(l) && parseFloat(l) > 0)
    .map(l => ({ amount: parseFloat(l), result: convert(parseFloat(l), from, to) }));

  const fromCur = CURRENCIES.find(c => c.code === from);
  const toCur = CURRENCIES.find(c => c.code === to);

  const handlePrint = () => window.print();

  return (
    <div style={{ minHeight: "100vh", background: "#0a0f1e", fontFamily: "'Sora', sans-serif", color: "#e8f0fe" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --gold: #f5c842;
          --accent: #4fffb0;
          --red: #ff5c5c;
          --bg: #0a0f1e;
          --card: #111827;
          --border: #1e2d4a;
          --text: #e8f0fe;
          --muted: #6b7fa3;
        }
        body { background: var(--bg); }
        .hero-bg {
          background: radial-gradient(ellipse 80% 40% at 50% 0%, #1a2a5e44 0%, transparent 70%),
                      radial-gradient(ellipse 40% 30% at 80% 20%, #f5c84220 0%, transparent 60%);
        }
        input, select, textarea {
          background: #0d1526;
          border: 1.5px solid var(--border);
          color: var(--text);
          border-radius: 10px;
          padding: 12px 16px;
          font-family: 'DM Mono', monospace;
          font-size: 15px;
          outline: none;
          transition: border 0.2s;
        }
        input:focus, select:focus, textarea:focus { border-color: var(--gold); }
        select option { background: #111827; }
        button { cursor: pointer; font-family: 'Sora', sans-serif; transition: all 0.18s; }
        .tab-btn {
          background: none;
          border: none;
          color: var(--muted);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 8px 20px;
          border-radius: 30px;
        }
        .tab-btn.active { background: #1e2d4a; color: var(--gold); }
        .tab-btn:hover:not(.active) { color: var(--text); }
        .card { background: var(--card); border: 1.5px solid var(--border); border-radius: 18px; padding: 24px; }
        .convert-btn {
          background: var(--gold);
          color: #0a0f1e;
          border: none;
          border-radius: 12px;
          padding: 14px 32px;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.04em;
        }
        .convert-btn:hover { background: #ffd95a; transform: translateY(-1px); box-shadow: 0 6px 24px #f5c84240; }
        .swap-btn {
          background: #1e2d4a;
          border: 1.5px solid var(--border);
          color: var(--gold);
          border-radius: 50%;
          width: 42px; height: 42px;
          font-size: 18px;
          display: flex; align-items: center; justify-content: center;
        }
        .swap-btn:hover { background: #253659; }
        .result-box {
          background: linear-gradient(135deg, #111e35, #0d1526);
          border: 2px solid var(--gold);
          border-radius: 16px;
          padding: 20px 24px;
        }
        .rate-pill {
          background: #1e2d4a;
          border-radius: 30px;
          padding: 5px 14px;
          font-size: 12px;
          color: var(--muted);
          font-family: 'DM Mono', monospace;
        }
        .live-dot {
          display: inline-block;
          width: 7px; height: 7px;
          background: var(--accent);
          border-radius: 50%;
          margin-right: 6px;
          animation: pulse 2s infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .history-row {
          border-bottom: 1px solid var(--border);
          padding: 12px 0;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr auto;
          gap: 8px;
          align-items: center;
          font-size: 13px;
        }
        .history-row:last-child { border-bottom: none; }
        .mono { font-family: 'DM Mono', monospace; }
        .print-btn {
          background: #1e2d4a;
          border: 1.5px solid var(--border);
          color: var(--text);
          border-radius: 10px;
          padding: 10px 20px;
          font-size: 13px;
          font-weight: 600;
        }
        .print-btn:hover { border-color: var(--gold); color: var(--gold); }
        .currency-select-wrap { position: relative; }
        .currency-flag { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 18px; pointer-events: none; }
        .currency-select-wrap select { padding-left: 40px; width: 100%; }
        @media print {
          body { background: white !important; color: black !important; }
          .no-print { display: none !important; }
          .print-area { color: black !important; }
        }
      `}</style>

      {/* Header */}
      <div className="hero-bg" style={{ padding: "32px 24px 0" }}>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", color: "var(--gold)", textTransform: "uppercase", marginBottom: 4 }}>
                East Africa Business
              </div>
              <h1 style={{ fontSize: "clamp(26px, 5vw, 38px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                Currency Converter
              </h1>
            </div>
            <div style={{ textAlign: "right" }}>
              {loading ? (
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Fetching rates…</div>
              ) : (
                <div style={{ fontSize: 12 }}>
                  <span className="live-dot" />
                  <span style={{ color: rateError ? "var(--muted)" : "var(--accent)", fontSize: 11, fontWeight: 600 }}>
                    {rateError ? "Fallback Rates" : "Live Rates"}
                  </span>
                  <div style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>{ratesTime}</div>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginTop: 24, background: "#0d1526", borderRadius: 40, padding: 4, width: "fit-content" }} className="no-print">
            {["converter", "bulk", "history"].map(t => (
              <button key={t} className={`tab-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
                {t === "converter" ? "⇄ Convert" : t === "bulk" ? "⊞ Bulk" : `📋 History${history.length ? ` (${history.length})` : ""}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 24px 48px" }}>

        {/* CONVERTER TAB */}
        {tab === "converter" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Amount */}
            <div className="card">
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 10 }}>Amount</div>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="Enter amount…"
                style={{ width: "100%", fontSize: 22, fontWeight: 600, padding: "14px 18px" }}
                onKeyDown={e => e.key === "Enter" && handleConvert()}
              />
            </div>

            {/* From / Swap / To */}
            <div className="card">
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 12, alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>From</div>
                  <div className="currency-select-wrap">
                    <span className="currency-flag">{CURRENCIES.find(c => c.code === from)?.flag}</span>
                    <select value={from} onChange={e => setFrom(e.target.value)}>
                      {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
                    </select>
                  </div>
                </div>
                <button className="swap-btn" onClick={swap} title="Swap currencies">⇄</button>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>To</div>
                  <div className="currency-select-wrap">
                    <span className="currency-flag">{CURRENCIES.find(c => c.code === to)?.flag}</span>
                    <select value={to} onChange={e => setTo(e.target.value)}>
                      {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Result */}
            {amount && !isNaN(amount) && parseFloat(amount) > 0 && (
              <div className="result-box">
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                  {fromCur?.flag} {fmt(parseFloat(amount))} {from} =
                </div>
                <div style={{ fontSize: "clamp(28px, 6vw, 44px)", fontWeight: 800, color: "var(--gold)", fontFamily: "'DM Mono', monospace", letterSpacing: "-0.02em" }}>
                  {toCur?.symbol} {fmt(result)}
                </div>
                <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>
                  {toCur?.flag} {toCur?.name}
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                  <span className="rate-pill">1 {from} = {fmt(rates[to] / rates[from], 4)} {to}</span>
                  <span className="rate-pill">1 {to} = {fmt(rates[from] / rates[to], 4)} {from}</span>
                </div>
              </div>
            )}

            {/* Convert Button */}
            <div style={{ display: "flex", gap: 12 }}>
              <button className="convert-btn" style={{ flex: 1 }} onClick={handleConvert}>
                Convert &amp; Save to History
              </button>
              <button className="print-btn no-print" onClick={handlePrint}>🖨 Print</button>
            </div>

            {/* All rates reference */}
            <div className="card" style={{ padding: "16px 20px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 12 }}>
                All Rates vs {from}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {CURRENCIES.filter(c => c.code !== from).map(c => (
                  <div key={c.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 14 }}>{c.flag} <strong>{c.code}</strong> <span style={{ color: "var(--muted)", fontSize: 12 }}>{c.name}</span></span>
                    <span className="mono" style={{ fontSize: 13, color: "var(--accent)" }}>{fmt(rates[c.code] / rates[from], 4)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BULK TAB */}
        {tab === "bulk" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card">
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 10 }}>
                Currency Pair
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 12, alignItems: "center" }}>
                <div className="currency-select-wrap">
                  <span className="currency-flag">{CURRENCIES.find(c => c.code === from)?.flag}</span>
                  <select value={from} onChange={e => setFrom(e.target.value)}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
                <button className="swap-btn" onClick={swap}>⇄</button>
                <div className="currency-select-wrap">
                  <span className="currency-flag">{CURRENCIES.find(c => c.code === to)?.flag}</span>
                  <select value={to} onChange={e => setTo(e.target.value)}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase", marginBottom: 10 }}>
                Amounts (one per line)
              </div>
              <textarea
                value={bulkAmounts}
                onChange={e => setBulkAmounts(e.target.value)}
                rows={6}
                style={{ width: "100%", resize: "vertical", lineHeight: 1.7 }}
              />
            </div>

            {bulkResults.length > 0 && (
              <div className="card" ref={printRef}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase" }}>
                    Bulk Results — {fromCur?.flag} {from} → {toCur?.flag} {to}
                  </div>
                  <button className="print-btn no-print" onClick={handlePrint}>🖨 Print</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", padding: "6px 0", borderBottom: "1px solid var(--border)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Amount ({from})</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", padding: "6px 0", borderBottom: "1px solid var(--border)", textTransform: "uppercase", letterSpacing: "0.1em", textAlign: "right" }}>Converted ({to})</div>
                  {bulkResults.map((r, i) => (
                    <>
                      <div key={`a${i}`} className="mono" style={{ padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: 14 }}>{fromCur?.symbol} {fmt(r.amount)}</div>
                      <div key={`b${i}`} className="mono" style={{ padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: 14, textAlign: "right", color: "var(--gold)", fontWeight: 600 }}>{toCur?.symbol} {fmt(r.result)}</div>
                    </>
                  ))}
                </div>
                <div style={{ marginTop: 14, fontSize: 12, color: "var(--muted)" }}>
                  Rate: 1 {from} = {fmt(rates[to] / rates[from], 4)} {to} · Generated {new Date().toLocaleString()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === "history" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {history.length === 0 ? (
              <div className="card" style={{ textAlign: "center", padding: "48px 24px", color: "var(--muted)" }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
                <div style={{ fontWeight: 600 }}>No conversions yet</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>Use the Converter tab and click "Convert &amp; Save"</div>
              </div>
            ) : (
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", color: "var(--muted)", textTransform: "uppercase" }}>
                    Conversion History ({history.length})
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="print-btn no-print" onClick={handlePrint}>🖨 Print</button>
                    <button className="print-btn no-print" onClick={() => setHistory([])} style={{ color: "var(--red)", borderColor: "#3a1a1a" }}>Clear</button>
                  </div>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <div style={{ minWidth: 400 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 80px", gap: 8, fontSize: 11, fontWeight: 700, color: "var(--muted)", padding: "6px 0", borderBottom: "1px solid var(--border)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      <div>From</div><div>To</div><div>Rate</div><div>Time</div>
                    </div>
                    {history.map(h => {
                      const hFrom = CURRENCIES.find(c => c.code === h.from);
                      const hTo = CURRENCIES.find(c => c.code === h.to);
                      return (
                        <div key={h.id} className="history-row">
                          <div className="mono" style={{ fontSize: 13 }}>
                            {hFrom?.flag} {fmt(h.amount)} {h.from}
                          </div>
                          <div className="mono" style={{ fontSize: 13, color: "var(--gold)", fontWeight: 600 }}>
                            {hTo?.flag} {fmt(h.result)} {h.to}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>
                            1 {h.from} = {fmt(rates[h.to] / rates[h.from], 3)} {h.to}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>{h.time}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 32, textAlign: "center", fontSize: 11, color: "var(--muted)", lineHeight: 1.8 }}>
          Covering KES · UGX · TZS · RWF · BIF · ETB · CDF · SOS · SSP · USD<br />
          Rates fetched live · For reference use only
        </div>
      </div>
    </div>
  );
}
