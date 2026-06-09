import { corsHeaders, getSummary, isConfigured, json } from './_store.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    json(res, 405, { success: false, message: 'Method not allowed.' });
    return;
  }

  if (!isConfigured()) {
    json(res, 200, {
      success: true,
      source: 'unconfigured',
      totalTests: 0,
      topPokemon: []
    });
    return;
  }

  try {
    const summary = await getSummary(3);
    json(res, 200, { success: true, source: 'remote', ...summary });
  } catch (error) {
    json(res, 500, { success: false, message: 'Unable to load stats summary.' });
  }
}
