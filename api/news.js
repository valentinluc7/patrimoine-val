/**
 * PATRIMOINE VAL — Serverless Function : /api/news
 * ─────────────────────────────────────────────────
 * Proxy sécurisé pour l'API Anthropic.
 * La clé ANTHROPIC_API_KEY reste côté serveur, jamais exposée au navigateur.
 *
 * Déploiement : Vercel détecte automatiquement ce dossier /api/
 * et expose la fonction sur https://votre-app.vercel.app/api/news
 *
 * Variables d'environnement requises sur Vercel :
 *   ANTHROPIC_API_KEY = sk-ant-...
 */

export default async function handler(req, res) {
  // Autoriser uniquement les POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const { tickers } = req.body

  if (!tickers || !Array.isArray(tickers)) {
    return res.status(400).json({ error: "tickers array required" })
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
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

    return res.status(200).json(parsed)
  } catch (err) {
    console.error("News API error:", err)
    return res.status(500).json({ error: "Failed to fetch news" })
  }
}
