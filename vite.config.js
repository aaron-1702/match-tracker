import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { getLastMatchesPayload } from './server/riotService.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      {
        name: 'local-riot-api',
        configureServer(server) {
          server.middlewares.use('/api/last-matches', async (req, res) => {
            if (req.method !== 'GET') {
              res.statusCode = 405
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Nur GET ist erlaubt.' }))
              return
            }

            const url = new URL(req.url || '/', 'http://localhost')
            const gameName = String(url.searchParams.get('gameName') || '').trim()
            const tagLine = String(url.searchParams.get('tagLine') || '').trim()

            if (!gameName || !tagLine) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Fehlende Parameter gameName oder tagLine.' }))
              return
            }

            try {
              const payload = await getLastMatchesPayload({
                gameName,
                tagLine,
                apiKey: env.RIOT_API_KEY,
                count: 5,
              })

              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(payload))
            } catch (error) {
              res.statusCode = error.statusCode || 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: error.message || 'Unbekannter Serverfehler.' }))
            }
          })
        },
      },
    ],
  }
})
