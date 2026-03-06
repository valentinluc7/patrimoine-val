/**
 * PATRIMOINE VAL — Netlify Function : quotes
 * ───────────────────────────────────────────
 * Proxy sécurisé pour Twelve Data (cours actions).
 * La clé TWELVE_DATA_KEY reste côté serveur Netlify.
 *
 * Variables d'environnement à ajouter sur Netlify :
 *   Site settings > Environment variables > Add variable
 *   → TWELVE_DATA_KEY = votre_clé
 */

export const handler = async (event) => {
  // Autoriser uniquement POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) }
  }

  let tickers
  try {
    const body = JSON.parse(event.body || "{}")
    tickers = body.tickers
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON body" }) }
  }

  if (!tickers || !Array.isArray(tickers) || tickers.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: "tickers array required" }) }
  }

  const key = process.env.TWELVE_DATA_KEY
  if (!key) {
    return {
      statusCode: 200,
      body: JSON.stringify({ prices: {}, message: "TWELVE_DATA_KEY not configured — using simulated prices" })
    }
  }

  try {
    const symbols = tickers.join(",")
    const url = `https://api.twelvedata.com/price?symbol=${symbols}&apikey=${key}`
    const response = await fetch(url)
    const data = await response.json()

    let prices = {}
    if (tickers.length === 1) {
      prices[tickers[0]] = parseFloat(data.price) || null
    } else {
      for (const [ticker, val] of Object.entries(data)) {
        prices[ticker] = parseFloat(val?.price) || null
      }
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prices }),
    }
  } catch (err) {
    console.error("Quotes error:", err)
    return { statusCode: 500, body: JSON.stringify({ error: "Failed to fetch quotes" }) }
  }
}
