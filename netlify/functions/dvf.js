/**
 * PATRIMOINE VAL — Netlify Function : dvf
 * ─────────────────────────────────────────
 * Proxy pour l'API DVF (données immobilières France).
 * Gratuit, sans clé API requise.
 *
 * Appel : GET /.netlify/functions/dvf?lat=48.85&lng=2.37&dist=500
 */

export const handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) }
  }

  const { lat, lng, dist = "500" } = event.queryStringParameters || {}

  if (!lat || !lng) {
    return { statusCode: 400, body: JSON.stringify({ error: "lat and lng are required" }) }
  }

  try {
    const url = `https://api.dvf.etalab.gouv.fr/dvf/point/?lat=${lat}&lon=${lng}&dist=${dist}`
    const response = await fetch(url)
    const data = await response.json()

    const transactions = (data.features || [])
      .map(f => ({
        date:    f.properties.date_mutation,
        prix:    f.properties.valeur_fonciere,
        surface: f.properties.surface_reelle_bati,
        type:    f.properties.type_local,
        prixM2:  f.properties.surface_reelle_bati > 0
          ? Math.round(f.properties.valeur_fonciere / f.properties.surface_reelle_bati)
          : null,
      }))
      .filter(t => t.surface > 0 && t.prix > 0)

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactions }),
    }
  } catch (err) {
    console.error("DVF error:", err)
    return { statusCode: 500, body: JSON.stringify({ error: "DVF unavailable" }) }
  }
}
