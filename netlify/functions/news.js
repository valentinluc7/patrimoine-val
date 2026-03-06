/**
 * PATRIMOINE VAL — Netlify Function : news
 * ─────────────────────────────────────────
 * Proxy sécurisé pour l'API Anthropic (fil d'actualité IA).
 *
 * Variables d'environnement à ajouter sur Netlify :
 *   Site settings > Environment variables > Add variable
 *   → ANTHROPIC_API_KEY = sk-ant-...
 */

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) }
  }

  let tickers
  try {
    const body = JSON.parse(event.body || "{}")
    tickers = body.tickers
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON" }) }
  }

  if (!tickers || !Array.isArray(tickers)) {
    return { statusCode: 400, body: JSON.stringify({ error: "tickers array required" }) }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return {
      statusCode: 200,
      body: JSON.stringify({ news: [], message: "ANTHROPIC_API_KEY not configured" })
    }
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: `Tu es analyste financier. Génère des actualités fictives mais réalistes. Réponds UNIQUEMENT en JSON valide sans backtick: {"news":[{"ticker":"...","headline":"...","summary":"...","sentiment":"positif|neutre|négatif","time":"il y a Xh"}]}. 6 actualités max 80 mots chacune.`,
        messages: [{
          role: "user",
          content: `Actualités pour: ${tickers.slice(0, 12).join(", ")}`,
        }],
      }),
    })

    const data = await response.json()
    const text = data.content?.map(c => c.text || "").join("") || "{}"
    const parsed = JSON.parse(text)

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    }
  } catch (err) {
    console.error("News error:", err)
    return { statusCode: 500, body: JSON.stringify({ error: "Failed to fetch news" }) }
  }
}
