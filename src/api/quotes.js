/**
 * PATRIMOINE VAL — Couche API
 * ─────────────────────────────────────────────────────────────
 * Toutes les fonctions qui communiquent avec les APIs externes.
 * Les clés API sont lues depuis les variables d'environnement Vite.
 *
 * APIS UTILISÉES :
 *   - Twelve Data   → cours temps réel + historique
 *   - Alpha Vantage → dividendes + données fondamentales
 *   - DVF (data.gouv.fr) → données immobilières France (gratuit, sans clé)
 *
 * SETUP :
 *   1. Copier .env.example → .env.local
 *   2. Renseigner vos clés API
 *   3. Sur Vercel : ajouter les mêmes variables dans Settings > Environment Variables
 */

const TWELVE_DATA_KEY  = import.meta.env.VITE_TWELVE_DATA_KEY  || ""
const ALPHA_VANTAGE_KEY = import.meta.env.VITE_ALPHA_VANTAGE_KEY || ""

// ─── COURS EN TEMPS RÉEL ─────────────────────────────────────────────────────

/**
 * Récupère le cours actuel d'un ou plusieurs tickers.
 * Utilise Twelve Data (limite : 800 req/jour en gratuit).
 *
 * @param {string[]} tickers  Ex: ["AAPL", "LVMH", "TTE"]
 * @returns {Object}          { AAPL: 189.3, LVMH: 672.4, ... }
 */
export async function fetchQuotes(tickers) {
  if (!TWELVE_DATA_KEY || tickers.length === 0) return {}

  // Twelve Data accepte plusieurs symboles séparés par virgule
  const symbols = tickers.join(",")
  const url = `https://api.twelvedata.com/price?symbol=${symbols}&apikey=${TWELVE_DATA_KEY}`

  try {
    const res = await fetch(url)
    const data = await res.json()

    // Normaliser la réponse (format différent si 1 ticker vs plusieurs)
    if (tickers.length === 1) {
      return { [tickers[0]]: parseFloat(data.price) }
    }
    return Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, parseFloat(v.price)])
    )
  } catch (err) {
    console.warn("Twelve Data: impossible de récupérer les cours", err)
    return {}
  }
}

// ─── HISTORIQUE DE COURS ──────────────────────────────────────────────────────

/**
 * Récupère l'historique mensuel d'un ticker.
 * Utilisé pour construire les graphiques historiques réels.
 *
 * @param {string} ticker   Ex: "AAPL"
 * @param {number} months   Nombre de mois d'historique
 * @returns {Array}         [{ date: "Jan 24", valeur: 182.5 }, ...]
 */
export async function fetchHistory(ticker, months = 24) {
  if (!TWELVE_DATA_KEY) return null

  const outputSize = Math.min(months + 5, 5000)
  const url = `https://api.twelvedata.com/time_series?symbol=${ticker}&interval=1month&outputsize=${outputSize}&apikey=${TWELVE_DATA_KEY}`

  try {
    const res = await fetch(url)
    const data = await res.json()
    if (!data.values) return null

    return data.values
      .slice(0, months)
      .reverse()
      .map(v => ({
        date: new Date(v.datetime).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
        valeur: parseFloat(v.close),
      }))
  } catch (err) {
    console.warn("Twelve Data: historique indisponible", err)
    return null
  }
}

// ─── DONNÉES FONDAMENTALES ────────────────────────────────────────────────────

/**
 * Récupère le dividende annuel et le rendement via Alpha Vantage.
 *
 * @param {string} ticker
 * @returns {{ dividendPerShare: number, dividendYield: number } | null}
 */
export async function fetchFundamentals(ticker) {
  if (!ALPHA_VANTAGE_KEY) return null

  const url = `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`

  try {
    const res = await fetch(url)
    const data = await res.json()
    return {
      dividendPerShare: parseFloat(data.DividendPerShare) || 0,
      dividendYield:    parseFloat(data.DividendYield)    || 0,
      peRatio:          parseFloat(data.PERatio)          || 0,
      marketCap:        parseFloat(data.MarketCapitalization) || 0,
      sector:           data.Sector || "",
    }
  } catch (err) {
    console.warn("Alpha Vantage: fondamentaux indisponibles", err)
    return null
  }
}

// ─── TAUX DE CHANGE ───────────────────────────────────────────────────────────

/**
 * Récupère le taux EUR/USD via Twelve Data.
 * Utilisé pour convertir les positions en USD vers EUR.
 *
 * @returns {number}  Taux EUR/USD (ex: 1.08)
 */
export async function fetchEURUSD() {
  if (!TWELVE_DATA_KEY) return 1.08  // fallback

  try {
    const res = await fetch(`https://api.twelvedata.com/price?symbol=EUR/USD&apikey=${TWELVE_DATA_KEY}`)
    const data = await res.json()
    return parseFloat(data.price) || 1.08
  } catch {
    return 1.08
  }
}

// ─── DONNÉES IMMOBILIÈRES (DVF - data.gouv.fr) ───────────────────────────────

/**
 * Récupère les transactions immobilières récentes autour d'une adresse.
 * DVF = Demandes de Valeurs Foncières, données officielles françaises.
 * API gratuite, sans clé requise.
 *
 * @param {number} lat   Latitude
 * @param {number} lng   Longitude
 * @param {number} dist  Distance en mètres (défaut: 500m)
 * @returns {Array}      Liste des transactions
 */
export async function fetchDVF(lat, lng, dist = 500) {
  const url = `https://api.dvf.etalab.gouv.fr/dvf/point/?lat=${lat}&lon=${lng}&dist=${dist}`

  try {
    const res = await fetch(url)
    const data = await res.json()
    return (data.features || []).map(f => ({
      date:    f.properties.date_mutation,
      prix:    f.properties.valeur_fonciere,
      surface: f.properties.surface_reelle_bati,
      type:    f.properties.type_local,
      prixM2:  f.properties.valeur_fonciere / f.properties.surface_reelle_bati,
    })).filter(t => t.surface > 0)
  } catch (err) {
    console.warn("DVF: données immobilières indisponibles", err)
    return []
  }
}

// ─── HOOK REACT : mise à jour auto des cours ─────────────────────────────────

/**
 * Hook qui rafraîchit les cours toutes les X minutes.
 * Retourne un objet { prices, loading, lastUpdate, refresh }.
 *
 * Utilisation dans un composant React :
 *   const { prices, loading, refresh } = useQuotes(["AAPL", "LVMH"], 5)
 *
 * @param {string[]} tickers
 * @param {number}   intervalMinutes  Intervalle de rafraîchissement (défaut: 5)
 */
export function useQuotes(tickers, intervalMinutes = 5) {
  // Ce hook est importé et utilisé dans App.jsx
  // Il est défini ici pour la lisibilité mais React doit être importé dans App.jsx
  throw new Error("Importer useQuotes depuis App.jsx directement")
}
