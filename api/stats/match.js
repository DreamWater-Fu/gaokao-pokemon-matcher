import {
  corsHeaders,
  getPokemonStat,
  getSummary,
  isConfigured,
  json,
  parseRequestBody,
  recordMatch,
  validateMatchPayload
} from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    json(res, 405, { success: false, message: 'Method not allowed.' });
    return;
  }

  const validation = validateMatchPayload(parseRequestBody(req));

  if (!validation.valid) {
    json(res, 400, { success: false, message: validation.message });
    return;
  }

  if (!isConfigured()) {
    json(res, 200, { success: true, counted: false, source: 'unconfigured' });
    return;
  }

  try {
    const result = await recordMatch(validation.value);
    const [summary, currentPokemonStat] = await Promise.all([
      getSummary(3),
      getPokemonStat(validation.value.pokemonId, validation.value.pokemonName)
    ]);

    json(res, 200, {
      success: true,
      source: 'remote',
      ...result,
      currentPokemonStat,
      ...summary
    });
  } catch (error) {
    json(res, 500, { success: false, message: 'Unable to record match stats.' });
  }
}
