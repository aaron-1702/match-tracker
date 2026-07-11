import { useMemo, useState } from 'react'
import './App.css'

const MATCH_TYPE_MAP = {
  400: { name: 'Normal', className: 'match-type-normal' },
  420: { name: 'Ranked Solo', className: 'match-type-ranked' },
  430: { name: 'Normal', className: 'match-type-normal' },
  440: { name: 'Ranked Flex', className: 'match-type-ranked' },
  450: { name: 'ARAM', className: 'match-type-aram' },
  700: { name: 'Clash', className: 'match-type-ranked' },
  830: { name: 'Co-op vs AI', className: 'match-type-other' },
  840: { name: 'Co-op vs AI', className: 'match-type-other' },
  850: { name: 'Co-op vs AI', className: 'match-type-other' },
  900: { name: 'URF', className: 'match-type-other' },
  920: { name: 'Poro King', className: 'match-type-other' },
  1020: { name: 'One for All', className: 'match-type-other' },
  1300: { name: 'Nexus Blitz', className: 'match-type-other' },
  1400: { name: 'Ultimate Spellbook', className: 'match-type-other' },
  1900: { name: 'URF', className: 'match-type-other' },
}

function getMatchType(queueId) {
  return MATCH_TYPE_MAP[queueId] || { name: 'Unbekannt', className: 'match-type-other' }
}

function formatLocalDateTime(isoDate) {
  if (!isoDate) {
    return '-'
  }

  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return '-'
  }

  return new Intl.DateTimeFormat('de-DE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed)
}

function App() {
  const [riotId, setRiotId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [theme, setTheme] = useState('night')

  const hasResults = useMemo(() => !!data, [data])

  const handleCheck = async () => {
    const cleanRiotId = riotId.trim()
    setError('')
    setData(null)

    if (!cleanRiotId.includes('#')) {
      setError('Bitte eine gueltige Riot ID im Format Name#Tag eingeben.')
      return
    }

    const [gameName, tagLine] = cleanRiotId.split('#')
    if (!gameName || !tagLine) {
      setError('Bitte eine gueltige Riot ID im Format Name#Tag eingeben.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `/api/last-matches?gameName=${encodeURIComponent(gameName)}&tagLine=${encodeURIComponent(tagLine)}`,
      )
      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error || `API Fehler (${response.status})`)
      }

      setData(payload)
    } catch (fetchError) {
      setError(fetchError.message || 'Unbekannter Fehler beim Abrufen der Daten.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={`app-shell theme-${theme}`}>
      <div className="app-card">
        <header className="app-header">
          <div>
            <p className="eyebrow">League Match Tracker</p>
            <h1>Last 5 Matches</h1>
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((prev) => (prev === 'night' ? 'day' : 'night'))}
          >
            {theme === 'night' ? 'Tag' : 'Nacht'}
          </button>
        </header>

        <section className="search-row" aria-label="Spielersuche">
          <label className="search-label" htmlFor="riotId">
            Riot ID
          </label>
          <div className="search-input-wrap">
            <input
              id="riotId"
              type="text"
              placeholder="Name#Tag"
              value={riotId}
              onChange={(event) => setRiotId(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !loading) {
                  handleCheck()
                }
              }}
            />
            <button type="button" className="check-button" onClick={handleCheck} disabled={loading}>
              {loading ? 'Laedt...' : 'Check'}
            </button>
          </div>
        </section>

        {error && <p className="status-message error">{error}</p>}

        {loading && <p className="status-message loading">Daten werden geladen...</p>}

        {hasResults && (
          <>
            <section className="summoner-card" aria-label="Summoner Info">
              <img src={data.summoner.icon} alt={`${data.summoner.name} Icon`} />
              <div>
                <h2>{data.summoner.name}</h2>
                <p>Level {data.summoner.level}</p>
              </div>
            </section>

            {data.latest_time_ago && (
              <p className="last-match-time">Letztes Spiel: {data.latest_time_ago}</p>
            )}

            <section className="matches-grid" aria-label="Matches">
              {data.matches.length === 0 && (
                <p className="status-message">Keine Matches gefunden oder noch keine Spiele gespielt.</p>
              )}

              {data.matches.map((match) => {
                const matchType = getMatchType(match.queue_id)

                return (
                  <article key={match.match_id} className="match-card">
                    <div className="match-media">
                      {match.champion_icon ? (
                        <img src={match.champion_icon} alt={`${match.champion} Icon`} className="champion-icon" />
                      ) : (
                        <div className="champion-icon fallback">?</div>
                      )}
                      <span className={`match-type ${matchType.className}`}>{matchType.name}</span>
                    </div>

                    <div className="match-content">
                      <h3>{match.champion}</h3>
                      <p>
                        <strong>Start:</strong> {formatLocalDateTime(match.game_start)}
                      </p>
                      <p>
                        <strong>Dauer:</strong> {match.duration}
                      </p>
                      <p className="match-id">{match.match_id}</p>
                    </div>
                  </article>
                )
              })}
            </section>
          </>
        )}
      </div>
    </main>
  )
}

export default App
