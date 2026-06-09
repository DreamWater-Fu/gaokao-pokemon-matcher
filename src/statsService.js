const submittedSessionPrefix = 'gaokao-pokemon-stat-submitted:';
const fallbackApiBase = 'https://gaokao-pokemon-matcher.vercel.app';

export const emptyStatsSummary = {
  totalTests: 0,
  topPokemon: [],
  pokemonStats: {},
  currentPokemonStat: null,
  source: 'empty'
};

export const remoteStatsUnavailableSummary = {
  ...emptyStatsSummary,
  source: 'unavailable'
};

export function formatTestCount(value = 0) {
  return new Intl.NumberFormat('zh-CN').format(Number(value || 0));
}

export function formatRate(rate = 0) {
  return `${Number(rate || 0).toFixed(1)}%`;
}

export function createResultSessionId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `result-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function isStatsUnavailable(summary) {
  return summary?.source === 'unconfigured' || summary?.source === 'unavailable';
}

function getStatsApiBase() {
  const configuredBase = import.meta.env.VITE_STATS_API_BASE;

  if (configuredBase) return configuredBase.replace(/\/$/, '');
  if (window.location.hostname.endsWith('vercel.app')) return '';

  return fallbackApiBase;
}

function getSiteSource() {
  const configuredSite = import.meta.env.VITE_SITE_SOURCE;

  if (configuredSite) return configuredSite;
  if (window.location.hostname.endsWith('.xyz')) return 'cn';
  if (window.location.hostname.endsWith('vercel.app')) return 'global';

  return 'local-preview';
}

function unavailableSummary(source = 'unavailable') {
  return {
    ...emptyStatsSummary,
    source
  };
}

function normalizePokemonStat(item, totalTests) {
  const pokemonId = Number(item?.pokemonId ?? item?.id);
  const count = Number(item?.count || 0);

  return {
    pokemonId,
    pokemonName: item?.pokemonName ?? item?.name ?? `#${pokemonId}`,
    count,
    percentage: Number(
      item?.percentage ?? (totalTests > 0 ? ((count / totalTests) * 100).toFixed(1) : 0)
    )
  };
}

function normalizeSummary(data, source = 'remote') {
  const totalTests = Number(data?.totalTests || 0);
  const topPokemon = Array.isArray(data?.topPokemon)
    ? data.topPokemon.map((item) => normalizePokemonStat(item, totalTests))
    : [];
  const pokemonStats = data?.pokemonStats && typeof data.pokemonStats === 'object'
    ? Object.fromEntries(
      Object.entries(data.pokemonStats).map(([pokemonId, item]) => [
        String(pokemonId),
        normalizePokemonStat(item, totalTests)
      ])
    )
    : {};

  return {
    totalTests,
    topPokemon,
    pokemonStats,
    currentPokemonStat: data?.currentPokemonStat
      ? normalizePokemonStat(data.currentPokemonStat, totalTests)
      : null,
    source
  };
}

export function getPokemonStatFromSummary(summary, pokemon) {
  if (!summary?.totalTests || !pokemon) return null;

  if (Number(summary.currentPokemonStat?.pokemonId) === Number(pokemon.id)) {
    return summary.currentPokemonStat;
  }

  const matched = summary.topPokemon?.find((item) => Number(item.pokemonId) === Number(pokemon.id));

  if (matched) return matched;

  const mapped = summary.pokemonStats?.[String(pokemon.id)];

  if (mapped) return mapped;

  return null;
}

export async function fetchStatsSummary() {
  try {
    const response = await fetch(`${getStatsApiBase()}/api/stats/summary`, {
      method: 'GET',
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error('Stats summary request failed.');
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('Stats summary response failed.');
    }

    if (data.source === 'unconfigured') {
      return unavailableSummary('unconfigured');
    }

    return normalizeSummary(data, data.source || 'remote');
  } catch {
    return remoteStatsUnavailableSummary;
  }
}

export async function submitMatchStats({ sessionId, pokemon }) {
  if (!pokemon?.id || !pokemon?.name || !sessionId) {
    return remoteStatsUnavailableSummary;
  }

  const submittedKey = `${submittedSessionPrefix}${sessionId}`;

  if (window.sessionStorage.getItem(submittedKey)) {
    return fetchStatsSummary();
  }

  window.sessionStorage.setItem(submittedKey, '1');

  try {
    const response = await fetch(`${getStatsApiBase()}/api/stats/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        pokemonId: pokemon.id,
        pokemonName: pokemon.name,
        site: getSiteSource()
      })
    });

    if (!response.ok) {
      throw new Error('Stats match request failed.');
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('Stats match response failed.');
    }

    if (data.source === 'unconfigured') {
      return unavailableSummary('unconfigured');
    }

    return normalizeSummary(data, data.source || 'remote');
  } catch {
    return remoteStatsUnavailableSummary;
  }
}
