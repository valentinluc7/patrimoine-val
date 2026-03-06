import { useState, useCallback, useEffect, useRef } from "react";
import { fetchQuotes, fetchEURUSD } from "./api/quotes.js";

/**
 * Hook : rafraîchit les cours en temps réel via /api/quotes (Vercel)
 * ou directement via Twelve Data en local.
 * Intervalle : toutes les 5 minutes par défaut.
 */
function useMarketPrices(tickers, intervalMin = 5) {
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const timerRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!tickers.length) return;
    setLoading(true);
    try {
      // En prod (Vercel) → passe par le proxy /api/quotes
      // En dev local → appelle Twelve Data directement
      let result = {};
      if (window.location.hostname !== "localhost") {
        const res = await fetch("/api/quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tickers }),
        });
        const data = await res.json();
        result = data.prices || {};
      } else {
        result = await fetchQuotes(tickers);
      }
      if (Object.keys(result).length > 0) {
        setPrices(result);
        setLastUpdate(new Date());
      }
    } catch (err) {
      console.warn("Market prices: fallback to mock data", err);
    }
    setLoading(false);
  }, [tickers.join(",")]);

  useEffect(() => {
    refresh();
    timerRef.current = setInterval(refresh, intervalMin * 60 * 1000);
    return () => clearInterval(timerRef.current);
  }, [refresh, intervalMin]);

  return { prices, loading, lastUpdate, refresh };
}
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const ACCOUNTS = [
  { id: "pea", label: "PEA", color: "#C9A84C", icon: "📈" },
  { id: "cto", label: "CTO", color: "#E8B84B", icon: "🏦" },
  { id: "per", label: "PER", color: "#D4915A", icon: "🔒" },
  { id: "av", label: "Assurance Vie", color: "#D4AF37", icon: "🛡️" },
  { id: "livret", label: "Livrets", color: "#C8A96E", icon: "💰" },
  { id: "pee", label: "PEE", color: "#CD9B3F", icon: "🏢" },
];

const SECTORS = ["Tech","Luxe","Énergie","Finance","Santé","ETF Monde","Obligataire","Épargne","Actions","Mixte","Aéronautique","Immobilier","Autre"];
const GEOS = ["France","Europe","USA","Monde","Asie","Emergents","Autre"];
const DIV_FREQS = ["-","trim.","semestr.","annuel","mensuel"];

const INITIAL_HOLDINGS = {
  pea: [
    { ticker: "LVMH", name: "LVMH Moët Hennessy", qty: 12, price: 672.40, cost: 580.00, sector: "Luxe", geo: "Europe", currency: "EUR", dividend: 13.00, divFreq: "annuel" },
    { ticker: "TTE", name: "TotalEnergies", qty: 50, price: 61.20, cost: 55.00, sector: "Énergie", geo: "Europe", currency: "EUR", dividend: 3.22, divFreq: "trim." },
    { ticker: "AIR", name: "Airbus Group", qty: 20, price: 168.50, cost: 130.00, sector: "Aéronautique", geo: "Europe", currency: "EUR", dividend: 1.80, divFreq: "annuel" },
    { ticker: "SAN", name: "Sanofi", qty: 35, price: 98.70, cost: 88.00, sector: "Santé", geo: "Europe", currency: "EUR", dividend: 3.76, divFreq: "annuel" },
    { ticker: "BNP", name: "BNP Paribas", qty: 40, price: 67.30, cost: 60.00, sector: "Finance", geo: "Europe", currency: "EUR", dividend: 4.60, divFreq: "annuel" },
    { ticker: "WORLD", name: "Amundi MSCI World ETF", qty: 80, price: 412.50, cost: 350.00, sector: "ETF Monde", geo: "Monde", currency: "EUR", dividend: 0, divFreq: "-" },
  ],
  cto: [
    { ticker: "AAPL", name: "Apple Inc.", qty: 25, price: 189.30, cost: 145.00, sector: "Tech", geo: "USA", currency: "USD", dividend: 0.96, divFreq: "trim." },
    { ticker: "MSFT", name: "Microsoft Corp.", qty: 15, price: 415.20, cost: 320.00, sector: "Tech", geo: "USA", currency: "USD", dividend: 2.96, divFreq: "trim." },
    { ticker: "NVDA", name: "NVIDIA Corp.", qty: 10, price: 875.40, cost: 600.00, sector: "Tech", geo: "USA", currency: "USD", dividend: 0.16, divFreq: "trim." },
    { ticker: "JPM", name: "JPMorgan Chase", qty: 20, price: 198.50, cost: 160.00, sector: "Finance", geo: "USA", currency: "USD", dividend: 4.60, divFreq: "trim." },
  ],
  per: [
    { ticker: "PERH", name: "Fonds Actions PER Horizons", qty: 1, price: 18420.00, cost: 15000.00, sector: "Mixte", geo: "Monde", currency: "EUR", dividend: 0, divFreq: "-" },
    { ticker: "PEREURO", name: "Fonds Euros Sécurisé", qty: 1, price: 12800.00, cost: 12000.00, sector: "Obligataire", geo: "Europe", currency: "EUR", dividend: 0, divFreq: "-" },
  ],
  av: [
    { ticker: "AV-UC1", name: "Lyxor MSCI World UC", qty: 45, price: 380.20, cost: 310.00, sector: "ETF Monde", geo: "Monde", currency: "EUR", dividend: 0, divFreq: "-" },
    { ticker: "AV-EURO", name: "Fonds Euros Garantis", qty: 1, price: 24500.00, cost: 24000.00, sector: "Obligataire", geo: "Europe", currency: "EUR", dividend: 0, divFreq: "-" },
  ],
  livret: [
    { ticker: "LA", name: "Livret A", qty: 1, price: 15000.00, cost: 15000.00, sector: "Épargne", geo: "France", currency: "EUR", dividend: 450.00, divFreq: "semestr." },
    { ticker: "LDDS", name: "LDDS", qty: 1, price: 8500.00, cost: 8500.00, sector: "Épargne", geo: "France", currency: "EUR", dividend: 255.00, divFreq: "semestr." },
  ],
  pee: [
    { ticker: "PEE-ACT", name: "FCPE Actions Entreprise", qty: 1, price: 9850.00, cost: 7500.00, sector: "Actions", geo: "France", currency: "EUR", dividend: 0, divFreq: "-" },
    { ticker: "PEE-DIV", name: "FCPE Diversifié", qty: 1, price: 5200.00, cost: 4500.00, sector: "Mixte", geo: "Europe", currency: "EUR", dividend: 0, divFreq: "-" },
  ],
};

const REAL_ESTATE = [
  { id: "rp", label: "Résidence Principale", address: "Paris 11e", type: "Appartement", surface: 72, rooms: 3, purchasePrice: 485000, purchaseYear: 2019, currentValue: 542000, estimatedRent: 1650, mortgage: { remaining: 378000, monthly: 1820, rate: 1.15, endYear: 2039 } },
  { id: "invest", label: "Investissement Locatif", address: "Lyon 6e", type: "Studio", surface: 32, rooms: 1, purchasePrice: 165000, purchaseYear: 2022, currentValue: 171000, estimatedRent: 780, currentRent: 750, isRented: true, mortgage: { remaining: 142000, monthly: 720, rate: 1.85, endYear: 2042 } },
];

const DIVIDENDS_CALENDAR = [
  { date: "Jan 2025", ticker: "TTE", amount: 80.50, account: "PEA" },
  { date: "Fév 2025", ticker: "AAPL", amount: 24.00, account: "CTO" },
  { date: "Fév 2025", ticker: "MSFT", amount: 44.40, account: "CTO" },
  { date: "Mar 2025", ticker: "TTE", amount: 80.50, account: "PEA" },
  { date: "Mar 2025", ticker: "JPM", amount: 92.00, account: "CTO" },
  { date: "Avr 2025", ticker: "LVMH", amount: 156.00, account: "PEA" },
  { date: "Avr 2025", ticker: "BNP", amount: 184.00, account: "PEA" },
  { date: "Mai 2025", ticker: "MSFT", amount: 44.40, account: "CTO" },
  { date: "Jun 2025", ticker: "LA", amount: 225.00, account: "Livret" },
  { date: "Jun 2025", ticker: "TTE", amount: 80.50, account: "PEA" },
  { date: "Jun 2025", ticker: "JPM", amount: 92.00, account: "CTO" },
  { date: "Sep 2025", ticker: "TTE", amount: 80.50, account: "PEA" },
  { date: "Déc 2025", ticker: "LA", amount: 225.00, account: "Livret" },
  { date: "Déc 2025", ticker: "LDDS", amount: 127.50, account: "Livret" },
];

const SECTOR_DATA = [
  { name: "Tech", value: 32, color: "#C9A84C" },
  { name: "Luxe", value: 18, color: "#D4AF37" },
  { name: "Énergie", value: 12, color: "#E8B84B" },
  { name: "Finance", value: 14, color: "#D4915A" },
  { name: "Santé", value: 8, color: "#CD9B3F" },
  { name: "ETF/Fonds", value: 11, color: "#C8A96E" },
  { name: "Épargne", value: 5, color: "#A07830" },
];

const GEO_DATA = [
  { name: "USA", value: 38, color: "#C9A84C" },
  { name: "Europe", value: 42, color: "#D4AF37" },
  { name: "France", value: 14, color: "#E8B84B" },
  { name: "Monde", value: 6, color: "#D4915A" },
];

const HORIZON_OPTIONS = [
  { label: "1 an", months: 12 },
  { label: "2 ans", months: 24 },
  { label: "3 ans", months: 36 },
  { label: "4 ans", months: 48 },
  { label: "5 ans", months: 60 },
  { label: "10 ans", months: 120 },
  { label: "15 ans", months: 180 },
  { label: "20 ans", months: 240 },
  { label: "25 ans", months: 300 },
  { label: "30 ans", months: 360 },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const fmt = (n, dec = 0) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);
const fmtE = (n) => `${fmt(n)} €`;

const generateHistory = (base, months, volatility = 0.035, trend = 0.005) => {
  const data = [];
  let val = base * Math.pow(1 / (1 + trend), months);
  const now = new Date();
  const step = months > 60 ? Math.max(1, Math.floor(months / 40)) : 1;
  for (let i = months; i >= 0; i -= step) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    val = val * Math.pow(1 + trend, step) * (1 + (Math.random() - 0.48) * volatility);
    const label = months > 60
      ? d.getFullYear().toString()
      : d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    data.push({ date: label, valeur: Math.round(Math.max(0, val)) });
  }
  return data;
};

const generatePrediction = (lastVal, months) => {
  const data = [];
  const now = new Date();
  const step = months > 60 ? Math.max(1, Math.floor(months / 40)) : 1;
  let opt = lastVal, base = lastVal, pess = lastVal;
  for (let i = step; i <= months; i += step) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const label = months > 60
      ? d.getFullYear().toString()
      : d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    opt = opt * Math.pow(1.008, step) * (1 + (Math.random() - 0.47) * 0.01);
    base = base * Math.pow(1.005, step);
    pess = pess * Math.pow(1.001, step) * (1 + (Math.random() - 0.52) * 0.008);
    data.push({ date: label, optimiste: Math.round(opt), base: Math.round(base), pessimiste: Math.round(pess) });
  }
  return data;
};

const calcAccount = (holdings, id) =>
  (holdings[id] || []).reduce((a, h) => ({ value: a.value + h.qty * h.price, cost: a.cost + h.qty * h.cost }), { value: 0, cost: 0 });

// ─── UI COMPONENTS ────────────────────────────────────────────────────────────

const Badge = ({ children, color = "#C9A84C" }) => (
  <span style={{ background: `${color}25`, color, border: `1px solid ${color}55`, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600 }}>
    {children}
  </span>
);

const KPICard = ({ label, value, sub, trend, color = "#C9A84C" }) => (
  <div style={{ background: "linear-gradient(135deg,#1e1a0e,#141008)", border: `1px solid ${color}40`, borderRadius: 12, padding: "18px 22px", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: 0, right: 0, width: 70, height: 70, background: `radial-gradient(circle,${color}18,transparent 70%)` }} />
    <div style={{ fontSize: 11, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: "'DM Mono',monospace", marginBottom: 6 }}>{label}</div>
    <div style={{ fontSize: 24, fontWeight: 700, color, fontFamily: "'Cormorant Garamond',serif", lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: "#a89060", marginTop: 5 }}>{sub}</div>}
    {trend !== undefined && <div style={{ fontSize: 12, color: trend >= 0 ? "#4ade80" : "#f87171", marginTop: 4, fontFamily: "'DM Mono',monospace" }}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(2)}%</div>}
  </div>
);

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e1a0e", border: "1px solid #C9A84C44", borderRadius: 8, padding: "10px 14px" }}>
      <div style={{ color: "#b8a070", fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color, fontSize: 12, fontFamily: "'DM Mono',monospace" }}>{p.name}: {fmtE(p.value)}</div>)}
    </div>
  );
};

const HorizonBar = ({ selected, onChange }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 18, alignItems: "center" }}>
    <span style={{ fontSize: 11, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginRight: 4 }}>Horizon :</span>
    {HORIZON_OPTIONS.map(h => (
      <button key={h.label} onClick={() => onChange(h)}
        style={{ background: selected.label === h.label ? "#C9A84C" : "#1e1a0e", color: selected.label === h.label ? "#0a0800" : "#c8a870", border: `1px solid ${selected.label === h.label ? "#C9A84C" : "#3a3018"}`, borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.15s" }}>
        {h.label}
      </button>
    ))}
  </div>
);

// ─── ADD ASSET MODAL ──────────────────────────────────────────────────────────

const EMPTY = { account: "pea", ticker: "", name: "", qty: "", price: "", cost: "", sector: "Tech", geo: "Europe", currency: "EUR", dividend: "0", divFreq: "-" };

const AddModal = ({ onClose, onSave }) => {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState({});
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  const save = () => {
    const e = {};
    if (!f.ticker.trim()) e.ticker = true;
    if (!f.name.trim()) e.name = true;
    if (!f.qty || isNaN(f.qty) || +f.qty <= 0) e.qty = true;
    if (!f.price || isNaN(f.price) || +f.price <= 0) e.price = true;
    if (!f.cost || isNaN(f.cost) || +f.cost <= 0) e.cost = true;
    setErr(e);
    if (Object.keys(e).length) return;
    onSave(f.account, { ticker: f.ticker.toUpperCase().trim(), name: f.name.trim(), qty: +f.qty, price: +f.price, cost: +f.cost, sector: f.sector, geo: f.geo, currency: f.currency, dividend: +f.dividend || 0, divFreq: f.divFreq });
    onClose();
  };

  const inp = (hasErr) => ({ width: "100%", background: "#0f0d07", border: `1px solid ${hasErr ? "#f87171" : "#3a3018"}`, borderRadius: 6, padding: "8px 10px", color: "#e8d5a0", fontSize: 13, outline: "none", fontFamily: "inherit" });
  const sel = { ...inp(false), cursor: "pointer" };
  const lbl = { fontSize: 11, color: "#b8a070", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" };

  const preview = f.qty && f.price && f.cost && +f.qty > 0 && +f.price > 0 && +f.cost > 0;
  const pnl = preview ? +f.qty * (+f.price - +f.cost) : 0;
  const pnlPct = preview && +f.cost > 0 ? ((+f.price - +f.cost) / +f.cost) * 100 : 0;

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000bb", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#141008", border: "1px solid #C9A84C44", borderRadius: 14, width: "100%", maxWidth: 500, maxHeight: "92vh", overflowY: "auto", padding: 26 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 700, color: "#C9A84C" }}>✦ Ajouter un actif</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#b8a070", fontSize: 24, cursor: "pointer", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Compte</label>
          <select value={f.account} onChange={e => set("account", e.target.value)} style={sel}>
            {ACCOUNTS.map(a => <option key={a.id} value={a.id}>{a.icon} {a.label}</option>)}
          </select>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Ticker {err.ticker && <span style={{ color: "#f87171" }}>*</span>}</label>
            <input value={f.ticker} onChange={e => set("ticker", e.target.value)} placeholder="ex: AAPL" style={inp(err.ticker)} />
          </div>
          <div>
            <label style={lbl}>Devise</label>
            <select value={f.currency} onChange={e => set("currency", e.target.value)} style={sel}>
              {["EUR","USD","GBP","CHF","JPY"].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Nom complet {err.name && <span style={{ color: "#f87171" }}>*</span>}</label>
          <input value={f.name} onChange={e => set("name", e.target.value)} placeholder="ex: Apple Inc." style={inp(err.name)} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Quantité {err.qty && <span style={{ color: "#f87171" }}>*</span>}</label>
            <input type="number" value={f.qty} onChange={e => set("qty", e.target.value)} placeholder="10" style={inp(err.qty)} />
          </div>
          <div>
            <label style={lbl}>Prix actuel {err.price && <span style={{ color: "#f87171" }}>*</span>}</label>
            <input type="number" value={f.price} onChange={e => set("price", e.target.value)} placeholder="150.00" style={inp(err.price)} />
          </div>
          <div>
            <label style={lbl}>Prix de revient {err.cost && <span style={{ color: "#f87171" }}>*</span>}</label>
            <input type="number" value={f.cost} onChange={e => set("cost", e.target.value)} placeholder="120.00" style={inp(err.cost)} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Secteur</label>
            <select value={f.sector} onChange={e => set("sector", e.target.value)} style={sel}>
              {SECTORS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label style={lbl}>Géographie</label>
            <select value={f.geo} onChange={e => set("geo", e.target.value)} style={sel}>
              {GEOS.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Dividende unitaire (€)</label>
            <input type="number" value={f.dividend} onChange={e => set("dividend", e.target.value)} placeholder="0.00" style={inp(false)} />
          </div>
          <div>
            <label style={lbl}>Fréquence</label>
            <select value={f.divFreq} onChange={e => set("divFreq", e.target.value)} style={sel}>
              {DIV_FREQS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>

        {preview && (
          <div style={{ background: "#1e1a0e", borderRadius: 8, padding: "12px 14px", marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#b8a070", marginBottom: 4 }}>
              <span>Valeur actuelle</span>
              <span style={{ color: "#C9A84C", fontFamily: "'DM Mono',monospace" }}>{fmtE(+f.qty * +f.price)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#b8a070" }}>
              <span>PnL latent</span>
              <span style={{ color: pnl >= 0 ? "#4ade80" : "#f87171", fontFamily: "'DM Mono',monospace" }}>
                {pnl >= 0 ? "+" : ""}{fmtE(pnl)} ({pnlPct >= 0 ? "+" : ""}{pnlPct.toFixed(1)}%)
              </span>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, background: "transparent", color: "#b8a070", border: "1px solid #3a3018", borderRadius: 8, padding: "10px", fontSize: 13, cursor: "pointer" }}>Annuler</button>
          <button onClick={save} style={{ flex: 2, background: "linear-gradient(135deg,#C9A84C,#8B6914)", color: "#0a0800", border: "none", borderRadius: 8, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>✦ Ajouter</button>
        </div>
      </div>
    </div>
  );
};

// ─── NEWS FEED ────────────────────────────────────────────────────────────────

const NewsFeed = ({ tickers }) => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const fetch_ = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000,
          system: `Tu es analyste financier. Génère des actualités fictives mais réalistes. Réponds UNIQUEMENT en JSON valide sans backtick: {"news":[{"ticker":"...","headline":"...","summary":"...","sentiment":"positif|neutre|négatif","time":"il y a Xh"}]}. 6 actualités max 80 mots chacune.`,
          messages: [{ role: "user", content: `Actualités pour: ${tickers.slice(0, 10).join(", ")}` }] })
      });
      const data = await resp.json();
      const parsed = JSON.parse(data.content.map(c => c.text || "").join(""));
      setNews(parsed.news || []);
    } catch {
      setNews([
        { ticker: "LVMH", headline: "LVMH : marges maintenues malgré la Chine", summary: "Le groupe de luxe affiche des résultats solides en Europe et aux États-Unis, compensant le ralentissement asiatique.", sentiment: "neutre", time: "il y a 2h" },
        { ticker: "NVDA", headline: "NVIDIA : nouveaux records portés par l'IA", summary: "Le fabricant de puces profite de la demande explosive pour ses accélérateurs H200 auprès des hyperscalers.", sentiment: "positif", time: "il y a 4h" },
        { ticker: "TTE", headline: "TotalEnergies confirme son dividende trimestriel", summary: "Le groupe pétrolier maintient sa distribution à 0,79€/action et accélère dans les renouvelables.", sentiment: "positif", time: "il y a 6h" },
        { ticker: "AAPL", headline: "Apple : cycle iPhone 17 très attendu", summary: "Les analystes anticipent un super-cycle smartphone en 2025, portés par les nouvelles fonctionnalités IA.", sentiment: "positif", time: "il y a 9h" },
        { ticker: "BNP", headline: "BNP Paribas résiste bien à la pression des taux", summary: "La banque française publie des résultats supérieurs aux attentes, avec une belle tenue des marges nettes.", sentiment: "positif", time: "il y a 11h" },
        { ticker: "AIR", headline: "Airbus : livraisons en hausse de 12% sur le trimestre", summary: "L'avionneur européen dépasse ses objectifs de livraisons trimestrielles, porté par la demande long-courrier.", sentiment: "positif", time: "il y a 14h" },
      ]);
    }
    setLoading(false); setLoaded(true);
  }, [tickers]);

  const sc = (s) => s === "positif" ? "#4ade80" : s === "négatif" ? "#f87171" : "#C9A84C";

  return !loaded && !loading ? (
    <div style={{ textAlign: "center", padding: "36px 0" }}>
      <button onClick={fetch_} style={{ background: "linear-gradient(135deg,#C9A84C,#8B6914)", color: "#0a0800", border: "none", borderRadius: 8, padding: "11px 26px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>✦ Charger les actualités</button>
      <div style={{ color: "#9a8a6a", fontSize: 12, marginTop: 8 }}>Synthèse IA · actifs de votre portefeuille</div>
    </div>
  ) : loading ? (
    <div style={{ textAlign: "center", padding: "36px 0", color: "#C9A84C", fontSize: 13 }}>Analyse des marchés en cours…</div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {news.map((n, i) => (
        <div key={i} style={{ background: "#0f0d07", border: "1px solid #2e2614", borderRadius: 10, padding: "12px 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Badge color={sc(n.sentiment)}>{n.ticker}</Badge>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: sc(n.sentiment), display: "inline-block" }} />
            </div>
            <span style={{ fontSize: 11, color: "#7a6a4a", fontFamily: "'DM Mono',monospace" }}>{n.time}</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e8d5a0", marginBottom: 3 }}>{n.headline}</div>
          <div style={{ fontSize: 12, color: "#a09070", lineHeight: 1.5 }}>{n.summary}</div>
        </div>
      ))}
      <button onClick={fetch_} style={{ background: "transparent", color: "#9a8a6a", border: "1px solid #2e2614", borderRadius: 8, padding: "7px", fontSize: 12, cursor: "pointer" }}>↻ Rafraîchir</button>
    </div>
  );
};

// ─── RENTAL SIMULATOR ─────────────────────────────────────────────────────────

const RentalSim = ({ property }) => {
  const [rent, setRent] = useState(property.estimatedRent);
  const [charges, setCharges] = useState(200);
  const [tax, setTax] = useState(30);
  const [vacancy, setVacancy] = useState(5);
  const [works, setWorks] = useState(1000);
  const annualRent = rent * 12 * (1 - vacancy / 100);
  const net = annualRent - charges * 12 - works;
  const netAfterTax = net - net * tax / 100;
  const gross = (annualRent / property.currentValue) * 100;
  const netYield = (netAfterTax / property.currentValue) * 100;

  const Slider = ({ label, value, onChange, min, max, step, format }) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: 12, color: "#b8a070" }}>{label}</span>
        <span style={{ fontSize: 12, color: "#C9A84C", fontFamily: "'DM Mono',monospace" }}>{format(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} style={{ width: "100%", accentColor: "#C9A84C" }} />
    </div>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      <div>
        <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Paramètres</div>
        <Slider label="Loyer mensuel (€)" value={rent} onChange={setRent} min={300} max={3000} step={50} format={v => `${v} €`} />
        <Slider label="Charges mensuelles (€)" value={charges} onChange={setCharges} min={0} max={600} step={20} format={v => `${v} €`} />
        <Slider label="Taux d'imposition (%)" value={tax} onChange={setTax} min={0} max={45} step={1} format={v => `${v}%`} />
        <Slider label="Vacance locative (%)" value={vacancy} onChange={setVacancy} min={0} max={20} step={1} format={v => `${v}%`} />
        <Slider label="Travaux annuels (€)" value={works} onChange={setWorks} min={0} max={10000} step={250} format={v => `${v} €`} />
      </div>
      <div>
        <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Résultats</div>
        {[
          { label: "Loyers bruts / an", val: fmtE(annualRent) },
          { label: "Charges & travaux", val: `-${fmtE(charges * 12 + works)}` },
          { label: "Net avant impôt", val: fmtE(net) },
          { label: `Fiscalité (${tax}%)`, val: `-${fmtE(net * tax / 100)}` },
          { label: "Net après impôt / an", val: fmtE(netAfterTax), hi: true },
          { label: "Net après impôt / mois", val: fmtE(netAfterTax / 12), hi: true },
        ].map((r, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #1e1a0e", color: r.hi ? "#C9A84C" : "#b8a070", fontWeight: r.hi ? 600 : 400 }}>
            <span style={{ fontSize: 13 }}>{r.label}</span>
            <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 13 }}>{r.val}</span>
          </div>
        ))}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
          <div style={{ background: "#1e1a0e", borderRadius: 8, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#9a8a6a", marginBottom: 3 }}>Rendement brut</div>
            <div style={{ fontSize: 22, color: "#D4AF37", fontFamily: "'Cormorant Garamond',serif", fontWeight: 700 }}>{gross.toFixed(2)}%</div>
          </div>
          <div style={{ background: "#1e1a0e", borderRadius: 8, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#9a8a6a", marginBottom: 3 }}>Rendement net</div>
            <div style={{ fontSize: 22, color: netYield > 3 ? "#4ade80" : "#f87171", fontFamily: "'Cormorant Garamond',serif", fontWeight: 700 }}>{netYield.toFixed(2)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [subTab, setSubTab] = useState("overview");
  const [selAcc, setSelAcc] = useState("pea");
  const [selProp, setSelProp] = useState(0);
  const [holdings, setHoldings] = useState(INITIAL_HOLDINGS);
  const [showModal, setShowModal] = useState(false);
  const [horizon, setHorizon] = useState(HORIZON_OPTIONS[1]);

  const addAsset = useCallback((acc, asset) => setHoldings(p => ({ ...p, [acc]: [...(p[acc] || []), asset] })), []);
  const removeAsset = useCallback((acc, ticker) => setHoldings(p => ({ ...p, [acc]: (p[acc] || []).filter(h => h.ticker !== ticker) })), []);

  // ── Cours en temps réel (Twelve Data via /api/quotes) ──────────────────────
  const allTickers = [...new Set(Object.values(holdings).flat().map(h => h.ticker))];
  const { prices: livePrices, loading: pricesLoading, lastUpdate, refresh: refreshPrices } = useMarketPrices(allTickers, 5);

  // Fusionner les prix live avec les données holdings (fallback sur prix mock si pas de clé API)
  const liveHoldings = Object.fromEntries(
    Object.entries(holdings).map(([acc, assets]) => [
      acc,
      assets.map(h => ({ ...h, price: livePrices[h.ticker] ?? h.price, isLive: !!livePrices[h.ticker] })),
    ])
  );

  const totalFin = ACCOUNTS.reduce((s, a) => s + calcAccount(liveHoldings, a.id).value, 0);
  const totalCost = ACCOUNTS.reduce((s, a) => s + calcAccount(liveHoldings, a.id).cost, 0);
  const totalPnl = totalFin - totalCost;
  const pnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
  const totalRe = REAL_ESTATE.reduce((s, p) => s + p.currentValue, 0);
  const totalDebt = REAL_ESTATE.reduce((s, p) => s + p.mortgage.remaining, 0);
  const net = totalFin + totalRe - totalDebt;
  const annualDiv = DIVIDENDS_CALENDAR.reduce((s, d) => s + d.amount, 0);

  // YTD: simulate ~6.5% from Jan 1
  const ytdFin = 6.5 + (Math.random() - 0.5) * 2;
  const ytdRe = 2.1 + (Math.random() - 0.5) * 0.5;

  const hist = generateHistory(totalFin, horizon.months);
  const lastHist = hist[hist.length - 1]?.valeur || totalFin;
  const pred = generatePrediction(lastHist, horizon.months);
  const reHist = generateHistory(totalRe, horizon.months, 0.015, 0.003);
  const rePred = generatePrediction(reHist[reHist.length - 1]?.valeur || totalRe, horizon.months);

  const divByMonth = DIVIDENDS_CALENDAR.reduce((a, d) => { a[d.date] = (a[d.date] || 0) + d.amount; return a; }, {});
  const divChart = Object.entries(divByMonth).map(([date, amount]) => ({ date, amount: Math.round(amount) }));

  const C = {
    app: { fontFamily: "'DM Sans',sans-serif", background: "#080600", minHeight: "100vh", color: "#e8d5a0" },
    nav: { background: "#0c0a05", borderBottom: "1px solid #2e2614", padding: "0 24px", display: "flex", alignItems: "center", position: "sticky", top: 0, zIndex: 100 },
    logo: { fontFamily: "'Cormorant Garamond',serif", fontSize: 20, fontWeight: 700, color: "#C9A84C", marginRight: 36, padding: "16px 0" },
    nb: (a) => ({ background: "none", border: "none", color: a ? "#C9A84C" : "#8a7a55", fontSize: 13, fontWeight: a ? 600 : 400, padding: "18px 14px", cursor: "pointer", borderBottom: a ? "2px solid #C9A84C" : "2px solid transparent", textTransform: "uppercase", letterSpacing: "0.05em", transition: "all 0.2s" }),
    wrap: { padding: "26px 22px", maxWidth: 1400, margin: "0 auto" },
    card: { background: "linear-gradient(135deg,#1e1a0e,#141008)", border: "1px solid #2e2614", borderRadius: 12, padding: 22 },
    g: (n) => ({ display: "grid", gridTemplateColumns: `repeat(${n},1fr)`, gap: 14 }),
    h2: { fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: "#C9A84C", marginBottom: 3 },
    sub: { fontSize: 13, color: "#a09070", marginBottom: 18 },
    tabs: { display: "flex", gap: 3, marginBottom: 18, background: "#0f0d07", borderRadius: 8, padding: 3, flexWrap: "wrap" },
    tb: (a) => ({ flex: 1, background: a ? "#C9A84C" : "transparent", color: a ? "#0a0800" : "#a09070", border: "none", borderRadius: 6, padding: "7px 9px", fontSize: 11, fontWeight: a ? 700 : 400, cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }),
  };

  return (
    <div style={C.app}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
      {showModal && <AddModal onClose={() => setShowModal(false)} onSave={addAsset} />}

      <nav style={C.nav}>
        <div style={C.logo}>✦ PATRIMO</div>
        {[["dashboard", "Tableau de bord"], ["finance", "Financier"], ["immo", "Immobilier"]].map(([id, lbl]) => (
          <button key={id} style={C.nb(tab === id)} onClick={() => { setTab(id); setSubTab("overview"); }}>{lbl}</button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setShowModal(true)} style={{ background: "linear-gradient(135deg,#C9A84C,#8B6914)", color: "#0a0800", border: "none", borderRadius: 7, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
            + Ajouter un actif
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: Object.keys(livePrices).length > 0 ? "#4ade80" : "#6a5a3a", boxShadow: Object.keys(livePrices).length > 0 ? "0 0 6px #4ade80" : "none" }} />
            <button onClick={refreshPrices} style={{ background: "none", border: "none", color: "#8a7a55", fontSize: 11, cursor: "pointer", fontFamily: "'DM Mono',monospace" }}>
              {pricesLoading ? "…" : lastUpdate ? `Màj ${lastUpdate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "Cours simulés"}
            </button>
          </div>
          <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, color: "#6a5a3a" }}>{new Date().toLocaleDateString("fr-FR")}</span>
        </div>
      </nav>

      <div style={C.wrap}>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div>
            <div style={{ marginBottom: 22 }}>
              <div style={C.h2}>Patrimoine Total</div>
              <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 46, fontWeight: 700, color: "#C9A84C", lineHeight: 1.1 }}>{fmtE(net)}</div>
              <div style={{ fontSize: 13, color: "#9a8a6a", marginTop: 3 }}>Actif net · hors dettes</div>
            </div>

            <div style={C.g(4)}>
              <KPICard label="Portefeuille Financier" value={fmtE(totalFin)} sub={`PnL : ${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%`} trend={pnlPct} />
              <KPICard label="Perf. Année en cours" value={`${ytdFin >= 0 ? "+" : ""}${ytdFin.toFixed(2)}%`} sub="YTD Financier" trend={ytdFin} color="#E8B84B" />
              <KPICard label="Patrimoine Immobilier" value={fmtE(totalRe)} sub={`${REAL_ESTATE.length} biens · YTD +${ytdRe.toFixed(1)}%`} color="#D4AF37" />
              <KPICard label="Dividendes / an" value={fmtE(annualDiv)} sub={`${((annualDiv / totalFin) * 100).toFixed(2)}% de rendement`} color="#D4915A" />
            </div>

            <div style={{ marginTop: 20 }}>
              <HorizonBar selected={horizon} onChange={setHorizon} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18 }}>
              <div style={C.card}>
                <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>Évolution du portefeuille financier</div>
                <div style={{ fontSize: 11, color: "#7a6a4a", marginBottom: 14 }}>Passé {horizon.label} + prévisions {horizon.label}</div>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={[...hist, ...pred.map(d => ({ date: d.date, valeur: null, ...d }))]}>
                    <defs>
                      <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#7a6a4a" }} />
                    <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                    <Tooltip content={<Tip />} />
                    <Line type="monotone" dataKey="valeur" name="Historique" stroke="#C9A84C" strokeWidth={2} dot={false} connectNulls={false} />
                    <Line type="monotone" dataKey="base" name="Prévision" stroke="#D4AF37" strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
                    <Line type="monotone" dataKey="optimiste" name="Optimiste" stroke="#4ade80" strokeWidth={1} strokeDasharray="3 4" dot={false} />
                    <Line type="monotone" dataKey="pessimiste" name="Pessimiste" stroke="#f87171" strokeWidth={1} strokeDasharray="3 4" dot={false} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "#b8a070" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div style={C.card}>
                <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Répartition par compte</div>
                {ACCOUNTS.map(a => {
                  const { value } = calcAccount(liveHoldings, a.id);
                  const pct = totalFin > 0 ? (value / totalFin) * 100 : 0;
                  return (
                    <div key={a.id} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                        <span style={{ fontSize: 12, color: "#d0b880" }}>{a.icon} {a.label}</span>
                        <span style={{ fontSize: 12, color: "#C9A84C", fontFamily: "'DM Mono',monospace" }}>{fmtE(value)}</span>
                      </div>
                      <div style={{ height: 4, background: "#1e1a0e", borderRadius: 2 }}>
                        <div style={{ height: "100%", background: a.color, borderRadius: 2, width: `${pct}%`, transition: "width 0.4s" }} />
                      </div>
                      <div style={{ fontSize: 10, color: "#7a6a4a", marginTop: 2 }}>{pct.toFixed(1)}%</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 18 }}>
              <div style={C.card}>
                <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>Prochains dividendes</div>
                {DIVIDENDS_CALENDAR.slice(0, 5).map((d, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #1e1a0e" }}>
                    <div><Badge>{d.ticker}</Badge><span style={{ fontSize: 12, color: "#8a7a55", marginLeft: 8 }}>{d.account}</span></div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 13, color: "#4ade80", fontFamily: "'DM Mono',monospace" }}>+{fmtE(d.amount)}</div>
                      <div style={{ fontSize: 11, color: "#7a6a4a" }}>{d.date}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={C.card}>
                <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>Biens immobiliers</div>
                {REAL_ESTATE.map(p => (
                  <div key={p.id} style={{ background: "#0f0d07", borderRadius: 8, padding: 12, marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#e8d5a0" }}>{p.label}</div>
                        <div style={{ fontSize: 11, color: "#a09070" }}>{p.address} · {p.surface}m²</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 14, color: "#D4AF37", fontFamily: "'Cormorant Garamond',serif", fontWeight: 700 }}>{fmtE(p.currentValue)}</div>
                        <div style={{ fontSize: 11, color: p.currentValue > p.purchasePrice ? "#4ade80" : "#f87171" }}>
                          {((p.currentValue - p.purchasePrice) / p.purchasePrice * 100).toFixed(1)}% achat
                        </div>
                      </div>
                    </div>
                    <div style={{ height: 3, background: "#1e1a0e", borderRadius: 2 }}>
                      <div style={{ height: "100%", borderRadius: 2, background: "#D4AF37", width: `${(1 - p.mortgage.remaining / p.purchasePrice) * 100}%` }} />
                    </div>
                    <div style={{ fontSize: 10, color: "#7a6a4a", marginTop: 3 }}>Remboursé à {((1 - p.mortgage.remaining / p.purchasePrice) * 100).toFixed(0)}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── FINANCE ── */}
        {tab === "finance" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 3 }}>
              <div style={C.h2}>Portefeuille Financier</div>
              <button onClick={() => setShowModal(true)} style={{ background: "linear-gradient(135deg,#C9A84C,#8B6914)", color: "#0a0800", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Ajouter un actif</button>
            </div>
            <div style={C.sub}>
              Total : {fmtE(totalFin)} · PnL : <span style={{ color: pnlPct >= 0 ? "#4ade80" : "#f87171" }}>{pnlPct >= 0 ? "+" : ""}{pnlPct.toFixed(2)}% ({fmtE(totalPnl)})</span>
              {" · "}YTD : <span style={{ color: "#4ade80" }}>+{ytdFin.toFixed(2)}%</span>
            </div>

            <div style={C.tabs}>
              {[["overview","Comptes"],["holdings","Positions"],["prediction","Prévisions"],["dividends","Dividendes"],["allocation","Allocation"],["news","Actualités IA"]].map(([id, lbl]) => (
                <button key={id} style={C.tb(subTab === id)} onClick={() => setSubTab(id)}>{lbl}</button>
              ))}
            </div>

            {subTab === "overview" && (
              <div>
                <div style={C.g(3)}>
                  {ACCOUNTS.map(a => {
                    const { value, cost } = calcAccount(liveHoldings, a.id);
                    const pnl = value - cost, pct = cost > 0 ? (pnl / cost) * 100 : 0;
                    return (
                      <div key={a.id} style={{ ...C.card, cursor: "pointer" }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = "#C9A84C55"}
                        onMouseLeave={e => e.currentTarget.style.borderColor = "#2e2614"}
                        onClick={() => { setSelAcc(a.id); setSubTab("holdings"); }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <div>
                            <div style={{ fontSize: 11, color: "#a09070", textTransform: "uppercase", letterSpacing: "0.1em" }}>{a.icon} {a.label}</div>
                            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: "#C9A84C", marginTop: 5 }}>{fmtE(value)}</div>
                          </div>
                          <span style={{ fontSize: 13, color: pct >= 0 ? "#4ade80" : "#f87171", fontFamily: "'DM Mono',monospace" }}>{pct >= 0 ? "+" : ""}{pct.toFixed(1)}%</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#a09070", marginTop: 5 }}>Investi : {fmtE(cost)} · PnL : <span style={{ color: pnl >= 0 ? "#4ade80" : "#f87171" }}>{pnl >= 0 ? "+" : ""}{fmtE(pnl)}</span></div>
                        <div style={{ marginTop: 10, height: 3, background: "#1e1a0e", borderRadius: 2 }}>
                          <div style={{ height: "100%", background: a.color, borderRadius: 2, width: `${totalFin > 0 ? (value / totalFin) * 100 : 0}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ ...C.card, marginTop: 18 }}>
                  <HorizonBar selected={horizon} onChange={setHorizon} />
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Historique {horizon.label}</div>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={hist}>
                      <defs>
                        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#7a6a4a" }} />
                      <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                      <Tooltip content={<Tip />} />
                      <Area type="monotone" dataKey="valeur" name="Valeur" stroke="#C9A84C" fill="url(#g2)" strokeWidth={2.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {subTab === "holdings" && (
              <div>
                <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
                  {ACCOUNTS.map(a => (
                    <button key={a.id} style={{ background: selAcc === a.id ? "#C9A84C" : "#0f0d07", color: selAcc === a.id ? "#0a0800" : "#d0b880", border: `1px solid ${selAcc === a.id ? "#C9A84C" : "#2e2614"}`, borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      onClick={() => setSelAcc(a.id)}>{a.icon} {a.label}</button>
                  ))}
                  <button onClick={() => setShowModal(true)} style={{ background: "transparent", color: "#C9A84C", border: "1px dashed #C9A84C55", borderRadius: 6, padding: "5px 12px", fontSize: 12, cursor: "pointer" }}>+ Ajouter</button>
                </div>
                <div style={C.card}>
                  {!(holdings[selAcc] || []).length ? (
                    <div style={{ textAlign: "center", padding: "36px 0", color: "#8a7a55" }}>
                      <div style={{ fontSize: 30, marginBottom: 8 }}>📭</div>
                      <div style={{ fontSize: 14, color: "#a09070", marginBottom: 12 }}>Aucun actif dans ce compte</div>
                      <button onClick={() => setShowModal(true)} style={{ background: "linear-gradient(135deg,#C9A84C,#8B6914)", color: "#0a0800", border: "none", borderRadius: 8, padding: "8px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+ Ajouter un actif</button>
                    </div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr style={{ borderBottom: "1px solid #2e2614" }}>
                            {["Actif","Secteur","Géo","Qté","Prix","Valeur","P.R.","PnL","%","Div/an",""].map(h => (
                              <th key={h} style={{ fontSize: 10, color: "#a09070", textAlign: h === "Actif" ? "left" : "right", padding: "7px 9px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(holdings[selAcc] || []).map((h, i) => {
                            const val = h.qty * h.price, cost = h.qty * h.cost, pnl = val - cost, pct = cost > 0 ? (pnl / cost) * 100 : 0;
                            const div = h.divFreq === "trim." ? h.dividend * 4 * h.qty : h.divFreq === "semestr." ? h.dividend * 2 * h.qty : h.divFreq === "annuel" ? h.dividend * h.qty : h.divFreq === "mensuel" ? h.dividend * 12 * h.qty : 0;
                            return (
                              <tr key={i} style={{ borderBottom: "1px solid #1e1a0e" }}
                                onMouseEnter={e => e.currentTarget.style.background = "#1e1a0e"}
                                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                                <td style={{ padding: "9px 9px" }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: "#e8d5a0" }}>{h.ticker}</div>
                                  <div style={{ fontSize: 11, color: "#a09070" }}>{h.name}</div>
                                </td>
                                <td style={{ padding: "9px", textAlign: "right" }}><Badge color="#D4915A">{h.sector}</Badge></td>
                                <td style={{ padding: "9px", textAlign: "right" }}><Badge color="#C8A96E">{h.geo}</Badge></td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: "#d0b880" }}>{h.qty}</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: "#e8d5a0" }}>{fmt(h.price, 2)}</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: "#C9A84C", fontWeight: 600 }}>{fmtE(val)}</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: "#a09070" }}>{fmtE(cost)}</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: pnl >= 0 ? "#4ade80" : "#f87171" }}>{pnl >= 0 ? "+" : ""}{fmtE(pnl)}</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: pct >= 0 ? "#4ade80" : "#f87171" }}>{pct >= 0 ? "+" : ""}{pct.toFixed(1)}%</td>
                                <td style={{ padding: "9px", textAlign: "right", fontFamily: "'DM Mono',monospace", fontSize: 12, color: div > 0 ? "#D4AF37" : "#3a3018" }}>{div > 0 ? fmtE(div) : "—"}</td>
                                <td style={{ padding: "9px", textAlign: "right" }}>
                                  <button onClick={() => removeAsset(selAcc, h.ticker)} style={{ background: "none", border: "none", color: "#6a4a4a", cursor: "pointer", fontSize: 14 }} title="Supprimer">✕</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {subTab === "prediction" && (
              <div>
                <HorizonBar selected={horizon} onChange={setHorizon} />
                <div style={C.g(3)}>
                  {[
                    { label: `Optimiste (${horizon.label})`, val: pred[pred.length-1]?.optimiste, color: "#4ade80" },
                    { label: `Base (${horizon.label})`, val: pred[pred.length-1]?.base, color: "#C9A84C" },
                    { label: `Pessimiste (${horizon.label})`, val: pred[pred.length-1]?.pessimiste, color: "#f87171" },
                  ].map((s, i) => <KPICard key={i} label={s.label} value={fmtE(s.val || 0)} trend={s.val ? ((s.val - totalFin) / totalFin) * 100 : 0} color={s.color} />)}
                </div>
                <div style={{ ...C.card, marginTop: 18 }}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Projections sur {horizon.label} · 3 scénarios</div>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={[...hist.slice(-Math.min(8, hist.length)), ...pred]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#7a6a4a" }} />
                      <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                      <Tooltip content={<Tip />} />
                      <Line type="monotone" dataKey="valeur" name="Historique" stroke="#C9A84C" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="optimiste" name="Optimiste" stroke="#4ade80" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Line type="monotone" dataKey="base" name="Base" stroke="#D4AF37" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Line type="monotone" dataKey="pessimiste" name="Pessimiste" stroke="#f87171" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {subTab === "dividends" && (
              <div>
                <div style={C.g(3)}>
                  <KPICard label="Dividendes annuels" value={fmtE(annualDiv)} />
                  <KPICard label="Moy. mensuelle" value={fmtE(annualDiv / 12)} color="#D4AF37" />
                  <KPICard label="Rendement dividende" value={`${((annualDiv / totalFin) * 100).toFixed(2)}%`} color="#D4915A" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18, marginTop: 18 }}>
                  <div style={C.card}>
                    <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Calendrier des versements</div>
                    <ResponsiveContainer width="100%" height={230}>
                      <BarChart data={divChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#7a6a4a" }} />
                        <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${v}€`} />
                        <Tooltip content={<Tip />} />
                        <Bar dataKey="amount" name="Dividendes" fill="#C9A84C" radius={[3,3,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={C.card}>
                    <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Détail</div>
                    <div style={{ maxHeight: 280, overflowY: "auto" }}>
                      {DIVIDENDS_CALENDAR.map((d, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #1e1a0e" }}>
                          <div><Badge>{d.ticker}</Badge><div style={{ fontSize: 10, color: "#7a6a4a", marginTop: 2 }}>{d.date}</div></div>
                          <span style={{ fontSize: 13, color: "#4ade80", fontFamily: "'DM Mono',monospace" }}>+{fmtE(d.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {subTab === "allocation" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <div style={C.card}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Répartition Sectorielle</div>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={SECTOR_DATA} cx="50%" cy="50%" outerRadius={90} dataKey="value">
                        {SECTOR_DATA.map((s, i) => <Cell key={i} fill={s.color} />)}
                      </Pie>
                      <Tooltip formatter={v => `${v}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                    {SECTOR_DATA.map(s => (
                      <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                        <span style={{ fontSize: 12, color: "#d0b880" }}>{s.name} <span style={{ color: "#C9A84C" }}>{s.value}%</span></span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={C.card}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Répartition Géographique</div>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={GEO_DATA} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value">
                        {GEO_DATA.map((g, i) => <Cell key={i} fill={g.color} />)}
                      </Pie>
                      <Tooltip formatter={v => `${v}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                    {GEO_DATA.map(g => (
                      <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: g.color }} />
                        <span style={{ fontSize: 12, color: "#d0b880" }}>{g.name} <span style={{ color: "#C9A84C" }}>{g.value}%</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {subTab === "news" && (
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18 }}>
                <div style={C.card}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Fil d'actualité · Synthèse IA</div>
                  <NewsFeed tickers={allTickers} />
                </div>
                <div style={C.card}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Actifs suivis</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {allTickers.map(t => <Badge key={t}>{t}</Badge>)}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── IMMOBILIER ── */}
        {tab === "immo" && (
          <div>
            <div style={C.h2}>Patrimoine Immobilier</div>
            <div style={C.sub}>
              Brut : {fmtE(totalRe)} · Dettes : {fmtE(totalDebt)} · Net : {fmtE(totalRe - totalDebt)}
              {" · "}YTD : <span style={{ color: ytdRe >= 0 ? "#4ade80" : "#f87171" }}>+{ytdRe.toFixed(2)}%</span>
            </div>

            <div style={C.g(4)}>
              <KPICard label="Valeur brute" value={fmtE(totalRe)} color="#D4AF37" />
              <KPICard label="Perf. Année en cours" value={`+${ytdRe.toFixed(2)}%`} sub="YTD Immobilier" trend={ytdRe} color="#E8B84B" />
              <KPICard label="Encours crédits" value={fmtE(totalDebt)} color="#D4915A" />
              <KPICard label="Valeur nette" value={fmtE(totalRe - totalDebt)} />
            </div>

            <div style={C.tabs}>
              {[["overview","Biens"],["credits","Crédits"],["prediction","Prévisions"],["rental","Simulation Locative"]].map(([id, lbl]) => (
                <button key={id} style={C.tb(subTab === id)} onClick={() => setSubTab(id)}>{lbl}</button>
              ))}
            </div>

            {subTab === "overview" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {REAL_ESTATE.map((p, i) => (
                  <div key={p.id} style={{ ...C.card, cursor: "pointer" }} onClick={() => { setSelProp(i); setSubTab("rental"); }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 18 }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#a09070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>🏠 {p.type}</div>
                        <div style={{ fontSize: 17, fontWeight: 700, color: "#e8d5a0" }}>{p.label}</div>
                        <div style={{ fontSize: 13, color: "#b8a070" }}>{p.address}</div>
                        <div style={{ fontSize: 12, color: "#a09070", marginTop: 3 }}>{p.surface}m² · {p.rooms} pièce{p.rooms > 1 ? "s" : ""} · {p.purchaseYear}</div>
                        {p.isRented && <div style={{ marginTop: 6 }}><Badge color="#4ade80">Loué {p.currentRent}€/mois</Badge></div>}
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#a09070", marginBottom: 3 }}>Valeur estimée</div>
                        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: "#D4AF37" }}>{fmtE(p.currentValue)}</div>
                        <div style={{ fontSize: 12, color: (p.currentValue - p.purchasePrice) > 0 ? "#4ade80" : "#f87171", marginTop: 2 }}>
                          {(p.currentValue - p.purchasePrice) > 0 ? "+" : ""}{fmtE(p.currentValue - p.purchasePrice)} ({((p.currentValue - p.purchasePrice) / p.purchasePrice * 100).toFixed(1)}%)
                        </div>
                        <div style={{ fontSize: 11, color: "#a09070", marginTop: 2 }}>Achat : {fmtE(p.purchasePrice)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#a09070", marginBottom: 3 }}>Crédit</div>
                        <div style={{ fontSize: 20, color: "#f87171", fontFamily: "'Cormorant Garamond',serif", fontWeight: 700 }}>{fmtE(p.mortgage.remaining)}</div>
                        <div style={{ fontSize: 12, color: "#b8a070", marginTop: 2 }}>{p.mortgage.rate}% · {p.mortgage.monthly}€/mois</div>
                        <div style={{ fontSize: 11, color: "#a09070" }}>Fin en {p.mortgage.endYear}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#a09070", marginBottom: 3 }}>Valeur nette</div>
                        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 20, fontWeight: 700, color: "#C9A84C" }}>{fmtE(p.currentValue - p.mortgage.remaining)}</div>
                        <div style={{ marginTop: 7, height: 4, background: "#1e1a0e", borderRadius: 2 }}>
                          <div style={{ height: "100%", background: "#C9A84C", borderRadius: 2, width: `${((p.currentValue - p.mortgage.remaining) / p.currentValue) * 100}%` }} />
                        </div>
                        <div style={{ fontSize: 11, color: "#a09070", marginTop: 3 }}>Capital propre : {(((p.currentValue - p.mortgage.remaining) / p.currentValue) * 100).toFixed(0)}%</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {subTab === "credits" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {REAL_ESTATE.map(p => {
                  const mi = (p.mortgage.remaining * p.mortgage.rate / 100) / 12;
                  const mc = p.mortgage.monthly - mi;
                  const amort = Array.from({ length: Math.min(10, p.mortgage.endYear - 2024) }, (_, i) => ({
                    year: String(2025 + i),
                    capital: Math.round(Math.max(0, p.mortgage.remaining - mc * 12 * i)),
                  }));
                  return (
                    <div key={p.id} style={C.card}>
                      <div style={{ fontSize: 16, fontWeight: 600, color: "#e8d5a0", marginBottom: 14 }}>{p.label}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 18 }}>
                        {[
                          { label: "Capital restant dû", val: fmtE(p.mortgage.remaining), color: "#f87171" },
                          { label: "Mensualité", val: fmtE(p.mortgage.monthly), color: "#C9A84C" },
                          { label: "Taux", val: `${p.mortgage.rate}%`, color: "#D4915A" },
                          { label: "Fin du crédit", val: String(p.mortgage.endYear), color: "#D4AF37" },
                        ].map((item, i) => (
                          <div key={i} style={{ background: "#0f0d07", borderRadius: 8, padding: "11px 13px" }}>
                            <div style={{ fontSize: 11, color: "#a09070", marginBottom: 3 }}>{item.label}</div>
                            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 19, fontWeight: 700, color: item.color }}>{item.val}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ fontSize: 12, color: "#b8a070", marginBottom: 10 }}>Amortissement du capital</div>
                      <ResponsiveContainer width="100%" height={190}>
                        <BarChart data={amort}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                          <XAxis dataKey="year" tick={{ fontSize: 10, fill: "#7a6a4a" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                          <Tooltip content={<Tip />} />
                          <Bar dataKey="capital" name="Capital restant" fill="#C9A84C" radius={[3,3,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  );
                })}
              </div>
            )}

            {subTab === "prediction" && (
              <div>
                <HorizonBar selected={horizon} onChange={setHorizon} />
                <div style={C.g(3)}>
                  {[
                    { label: `Optimiste (${horizon.label})`, val: rePred[rePred.length-1]?.optimiste, color: "#4ade80" },
                    { label: `Base (${horizon.label})`, val: rePred[rePred.length-1]?.base, color: "#D4AF37" },
                    { label: `Pessimiste (${horizon.label})`, val: rePred[rePred.length-1]?.pessimiste, color: "#f87171" },
                  ].map((s, i) => <KPICard key={i} label={s.label} value={fmtE(s.val || 0)} trend={s.val ? ((s.val - totalRe) / totalRe) * 100 : 0} color={s.color} />)}
                </div>
                <div style={{ ...C.card, marginTop: 18 }}>
                  <div style={{ fontSize: 12, color: "#b8a070", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Projection immobilière sur {horizon.label}</div>
                  <ResponsiveContainer width="100%" height={290}>
                    <LineChart data={[...reHist.slice(-Math.min(6, reHist.length)), ...rePred]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e1a0e" />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#7a6a4a" }} />
                      <YAxis tick={{ fontSize: 9, fill: "#7a6a4a" }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                      <Tooltip content={<Tip />} />
                      <Line type="monotone" dataKey="valeur" name="Historique" stroke="#D4AF37" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="optimiste" name="Optimiste" stroke="#4ade80" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Line type="monotone" dataKey="base" name="Base" stroke="#C9A84C" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Line type="monotone" dataKey="pessimiste" name="Pessimiste" stroke="#f87171" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {subTab === "rental" && (
              <div>
                <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
                  {REAL_ESTATE.map((p, i) => (
                    <button key={i} style={{ background: selProp === i ? "#C9A84C" : "#0f0d07", color: selProp === i ? "#0a0800" : "#d0b880", border: `1px solid ${selProp === i ? "#C9A84C" : "#2e2614"}`, borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      onClick={() => setSelProp(i)}>🏠 {p.label}</button>
                  ))}
                </div>
                <div style={C.card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: "#e8d5a0" }}>{REAL_ESTATE[selProp].label}</div>
                      <div style={{ fontSize: 13, color: "#b8a070" }}>{REAL_ESTATE[selProp].address} · {REAL_ESTATE[selProp].surface}m²</div>
                    </div>
                    {REAL_ESTATE[selProp].isRented ? <Badge color="#4ade80">✓ Loué actuellement</Badge> : <Badge color="#f87171">Simulation</Badge>}
                  </div>
                  <RentalSim property={REAL_ESTATE[selProp]} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`*{box-sizing:border-box}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:#080600}::-webkit-scrollbar-thumb{background:#2e2614;border-radius:3px}input::placeholder{color:#5a4a2a}select option{background:#1e1a0e;color:#e8d5a0}`}</style>
    </div>
  );
}
