export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

const keyPrefix = 'gaokao:pokemon:stats';
const sessionTtlSeconds = 60 * 60 * 24 * 14;

export function json(res, statusCode, payload) {
  Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(statusCode).json(payload);
}

export function isConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function redis(command) {
  if (!isConfigured()) {
    throw new Error('Stats storage is not configured.');
  }

  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });

  if (!response.ok) {
    throw new Error(`Redis request failed with ${response.status}.`);
  }

  const data = await response.json();

  if (data?.error) {
    throw new Error(data.error);
  }

  return data?.result;
}

function parseHashEntries(entries) {
  if (!Array.isArray(entries)) return {};

  const result = {};

  for (let index = 0; index < entries.length; index += 2) {
    result[entries[index]] = entries[index + 1];
  }

  return result;
}

function buildSummary(totalTests, countEntries, nameEntries, limit = 3) {
  const counts = parseHashEntries(countEntries);
  const names = parseHashEntries(nameEntries);
  const total = Number(totalTests || 0);
  const pokemonList = Object.entries(counts)
    .map(([pokemonId, count]) => ({
      pokemonId: Number(pokemonId),
      pokemonName: names[pokemonId] || `#${pokemonId}`,
      count: Number(count || 0),
      percentage: total > 0 ? Number(((Number(count || 0) / total) * 100).toFixed(1)) : 0
    }))
    .filter((item) => Number.isFinite(item.pokemonId) && item.count > 0)
    .sort((a, b) => b.count - a.count);
  const pokemonStats = pokemonList.reduce((result, item) => {
    result[String(item.pokemonId)] = item;
    return result;
  }, {});
  const topPokemon = pokemonList.slice(0, limit);

  return { totalTests: total, topPokemon, pokemonStats };
}

export function parseRequestBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;

  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

export function validateMatchPayload(body) {
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
  const pokemonId = Number(body?.pokemonId);
  const pokemonName = typeof body?.pokemonName === 'string' ? body.pokemonName.trim() : '';
  const rawSite = typeof body?.site === 'string' ? body.site.trim() : '';
  const site = /^[a-zA-Z0-9_-]{1,24}$/.test(rawSite) ? rawSite : 'unknown';

  if (!/^[a-zA-Z0-9:_-]{8,80}$/.test(sessionId)) {
    return { valid: false, message: 'Invalid sessionId.' };
  }

  if (!Number.isInteger(pokemonId) || pokemonId < 1 || pokemonId > 2000) {
    return { valid: false, message: 'Invalid pokemonId.' };
  }

  if (!pokemonName || pokemonName.length > 40) {
    return { valid: false, message: 'Invalid pokemonName.' };
  }

  return {
    valid: true,
    value: { sessionId, pokemonId, pokemonName, site }
  };
}

export async function getSummary(limit = 3) {
  const [totalTests, countEntries, nameEntries] = await Promise.all([
    redis(['GET', `${keyPrefix}:total`]),
    redis(['HGETALL', `${keyPrefix}:pokemonCounts`]),
    redis(['HGETALL', `${keyPrefix}:pokemonNames`])
  ]);

  return buildSummary(totalTests, countEntries, nameEntries, limit);
}

export async function getPokemonStat(pokemonId, fallbackName = '') {
  const [totalTests, count, storedName] = await Promise.all([
    redis(['GET', `${keyPrefix}:total`]),
    redis(['HGET', `${keyPrefix}:pokemonCounts`, String(pokemonId)]),
    redis(['HGET', `${keyPrefix}:pokemonNames`, String(pokemonId)])
  ]);
  const total = Number(totalTests || 0);
  const currentCount = Number(count || 0);

  return {
    pokemonId: Number(pokemonId),
    pokemonName: storedName || fallbackName || `#${pokemonId}`,
    count: currentCount,
    percentage: total > 0 ? Number(((currentCount / total) * 100).toFixed(1)) : 0
  };
}

export async function recordMatch({ sessionId, pokemonId, pokemonName, site = 'unknown' }) {
  const sessionKey = `${keyPrefix}:sessions:${sessionId}`;
  const created = await redis([
    'SET',
    sessionKey,
    JSON.stringify({ pokemonId, pokemonName, site, timestamp: Date.now() }),
    'NX',
    'EX',
    String(sessionTtlSeconds)
  ]);

  if (created !== 'OK') {
    return { counted: false };
  }

  await Promise.all([
    redis(['INCR', `${keyPrefix}:total`]),
    redis(['HINCRBY', `${keyPrefix}:pokemonCounts`, String(pokemonId), '1']),
    redis(['HSET', `${keyPrefix}:pokemonNames`, String(pokemonId), pokemonName]),
    redis(['HINCRBY', `${keyPrefix}:siteCounts`, site, '1'])
  ]);

  return { counted: true };
}
