const REGION = 'europe'
const PLATFORM = 'euw1'
const DDRAGON_VERSION = '14.10.1'

function toApiError(statusCode, fallbackMessage, details = '') {
  const trimmedDetails = String(details || '').trim()

  if (statusCode === 403) {
    return new Error('API-Key abgelaufen oder ungueltig. Bitte auf developer.riotgames.com neu generieren.')
  }

  if (statusCode === 404) {
    return new Error('Spieler nicht gefunden. Bitte Riot ID ueberpruefen.')
  }

  if (statusCode === 429) {
    return new Error('Rate Limit erreicht. Bitte kurz warten und erneut versuchen.')
  }

  if (statusCode === 401) {
    return new Error('Nicht autorisiert. API-Key ungueltig.')
  }

  return new Error(trimmedDetails || fallbackMessage)
}

function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(Number(totalSeconds) || 0, 0)
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const seconds = safeSeconds % 60

  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}

function formatTimeSince(matchStartIso) {
  if (!matchStartIso) {
    return null
  }

  const start = new Date(matchStartIso)
  if (Number.isNaN(start.getTime())) {
    return null
  }

  const elapsedMs = Date.now() - start.getTime()
  if (elapsedMs <= 0) {
    return 'gerade eben'
  }

  const totalMinutes = Math.floor(elapsedMs / 60000)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60

  const parts = []
  if (days > 0) {
    parts.push(`${days} Tag${days === 1 ? '' : 'e'}`)
  }
  if (hours > 0) {
    parts.push(`${hours} Stunde${hours === 1 ? '' : 'n'}`)
  }
  if (minutes > 0) {
    parts.push(`${minutes} Minute${minutes === 1 ? '' : 'n'}`)
  }

  if (parts.length === 0) {
    return 'weniger als eine Minute her'
  }

  return `${parts.join(' ')} her`
}

async function riotRequest(url, apiKey, fallbackMessage) {
  const response = await fetch(url, {
    headers: {
      'X-Riot-Token': apiKey,
    },
  })

  if (!response.ok) {
    const details = await response.text()
    const error = toApiError(response.status, fallbackMessage, details)
    error.statusCode = response.status
    throw error
  }

  return response.json()
}

async function getAccountInfo(gameName, tagLine, apiKey) {
  const encodedName = encodeURIComponent(gameName)
  const encodedTag = encodeURIComponent(tagLine)
  const url = `https://${REGION}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodedName}/${encodedTag}`

  return riotRequest(url, apiKey, 'Fehler beim Laden der Account-Daten.')
}

async function getSummonerInfo(puuid, apiKey) {
  const url = `https://${PLATFORM}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`

  return riotRequest(url, apiKey, 'Fehler beim Laden der Summoner-Daten.')
}

async function getMatchIds(puuid, apiKey, count = 5) {
  const url = `https://${REGION}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`

  return riotRequest(url, apiKey, 'Fehler beim Laden der Match-Liste.')
}

async function getMatchDetails(matchId, apiKey) {
  const url = `https://${REGION}.api.riotgames.com/lol/match/v5/matches/${matchId}`

  return riotRequest(url, apiKey, 'Fehler beim Laden eines Matches.')
}

function buildChampionIcon(championName) {
  if (!championName) {
    return ''
  }

  const cleanName = String(championName).replace(/\s+/g, '')
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${cleanName}.png`
}

export async function getLastMatchesPayload({ gameName, tagLine, apiKey, count = 5 }) {
  if (!apiKey || !String(apiKey).startsWith('RGAPI-')) {
    const keyError = new Error('RIOT_API_KEY fehlt oder ist ungueltig. Bitte in den Environment Variables setzen.')
    keyError.statusCode = 500
    throw keyError
  }

  const accountInfo = await getAccountInfo(gameName, tagLine, apiKey)
  const puuid = accountInfo.puuid

  const [summonerInfo, matchIds] = await Promise.all([
    getSummonerInfo(puuid, apiKey),
    getMatchIds(puuid, apiKey, count),
  ])

  const matches = []

  for (const matchId of matchIds) {
    try {
      const match = await getMatchDetails(matchId, apiKey)
      const info = match.info
      const participant = info?.participants?.find((entry) => entry.puuid === puuid)

      matches.push({
        match_id: matchId,
        game_start: info?.gameStartTimestamp ? new Date(info.gameStartTimestamp).toISOString() : null,
        duration: formatDuration(info?.gameDuration),
        champion: participant?.championName || 'Unbekannt',
        champion_icon: buildChampionIcon(participant?.championName),
        queue_id: info?.queueId || 0,
      })
    } catch {
      matches.push({
        match_id: matchId,
        game_start: null,
        duration: '-',
        champion: 'Fehler beim Laden',
        champion_icon: '',
        queue_id: 0,
      })
    }
  }

  return {
    summoner: {
      name: accountInfo.gameName,
      level: summonerInfo.summonerLevel,
      icon: `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/profileicon/${summonerInfo.profileIconId}.png`,
    },
    matches,
    latest_time_ago: matches[0] ? formatTimeSince(matches[0].game_start) : null,
  }
}
