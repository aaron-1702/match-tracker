import { getLastMatchesPayload } from '../server/riotService.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Nur GET ist erlaubt.' })
    return
  }

  const gameName = String(req.query?.gameName || '').trim()
  const tagLine = String(req.query?.tagLine || '').trim()

  if (!gameName || !tagLine) {
    res.status(400).json({ error: 'Fehlende Parameter gameName oder tagLine.' })
    return
  }

  try {
    const payload = await getLastMatchesPayload({
      gameName,
      tagLine,
      apiKey: process.env.RIOT_API_KEY,
      count: 5,
    })

    res.status(200).json(payload)
  } catch (error) {
    const statusCode = error.statusCode || 500
    res.status(statusCode).json({ error: error.message || 'Unbekannter Serverfehler.' })
  }
}
