/**
 * PATRIMOINE VAL — Serverless Function : /api/dvf
 * ─────────────────────────────────────────────────
 * Proxy pour l'API DVF (Demandes de Valeurs Foncières).
 * Données immobilières officielles françaises — gratuit, sans clé.
 *
 * Appel : GET /api/dvf?lat=48.85&lng=2.37&dist=500
 */

export default async function handler(req, res) {
  const { lat, lng, dist = 500 } = req.query

  if (!lat || !lng) {
    return res.status(400).json({ error: "lat and lng are required" })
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

    return res.status(200).json({ transactions })
  } catch (err) {
    console.error("DVF error:", err)
    return res.status(500).json({ error: "DVF unavailable" })
  }
}
