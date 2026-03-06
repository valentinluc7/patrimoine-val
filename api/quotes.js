/**
 * PATRIMOINE VAL — Serverless Function : /api/quotes
 * ────────────────────────────────────────────────────
 * Proxy sécurisé pour Twelve Data.
 * Évite les problèmes CORS et protège votre clé API.
 *
 * Variables d'environnement requises sur Vercel :
 *   TWELVE_DATA_KEY = votre_clé
 *
 * Appel depuis le front : POST /api/quotes { tickers: ["AAPL", "LVMH"] }
 */

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const { tickers } = req.body

  if (!tickers || !Array.isArray(tickers) || tickers.length === 0) {
    return res.status(400).json({ error: "tickers array required" })
  }

  const key = process.env.TWELVE_DATA_KEY
  if (!key) {
    return res.status(500).json({ error: "TWELVE_DATA_KEY not configured" })
  }

  try {
    const symbols = tickers.join(",")
    const url = `https://api.twelvedata.com/price?symbol=${symbols}&apikey=${key}`

    const response = await fetch(url)
    const data = await response.json()

    // Normaliser : un ticker = { price: "..." }, plusieurs = { AAPL: { price: "..." }, ... }
    let prices = {}
    if (tickers.length === 1) {
      prices[tickers[0]] = parseFloat(data.price) || null
    } else {
      for (const [ticker, val] of Object.entries(data)) {
        prices[ticker] = parseFloat(val?.price) || null
      }
    }

    return res.status(200).json({ prices })
  } catch (err) {
    console.error("Quotes API error:", err)
    return res.status(500).json({ error: "Failed to fetch quotes" })
  }
}
