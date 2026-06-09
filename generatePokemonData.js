#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const TOTAL = 1025;
const API_ROOT = 'https://pokeapi.co/api/v2';
const OUT_FILE = path.resolve(process.cwd(), 'src', 'pokemon.json');
const CACHE_DIR = path.resolve(process.cwd(), '.cache', 'pokeapi');
const CONCURRENCY = 8;
const RETRY_LIMIT = 4;

const TYPE_ZH = {
  normal: '一般',
  fire: '火',
  water: '水',
  electric: '电',
  grass: '草',
  ice: '冰',
  fighting: '格斗',
  poison: '毒',
  ground: '地面',
  flying: '飞行',
  psychic: '超能力',
  bug: '虫',
  rock: '岩石',
  ghost: '幽灵',
  dragon: '龙',
  dark: '恶',
  steel: '钢',
  fairy: '妖精'
};

const GENERATION_ZH = {
  'generation-i': '第一世代',
  'generation-ii': '第二世代',
  'generation-iii': '第三世代',
  'generation-iv': '第四世代',
  'generation-v': '第五世代',
  'generation-vi': '第六世代',
  'generation-vii': '第七世代',
  'generation-viii': '第八世代',
  'generation-ix': '第九世代'
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const slugFromUrl = (url) =>
  url.replace(API_ROOT, '').replace(/^\/+|\/+$/g, '').replaceAll('/', '__');

const cachePathFor = (url) => path.join(CACHE_DIR, `${slugFromUrl(url)}.json`);

async function readCachedJson(url) {
  try {
    return JSON.parse(await fs.readFile(cachePathFor(url), 'utf-8'));
  } catch {
    return null;
  }
}

async function writeCachedJson(url, data) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.writeFile(cachePathFor(url), JSON.stringify(data), 'utf-8');
}

async function fetchJson(url, attempt = 1) {
  const cached = await readCachedJson(url);
  if (cached) return cached;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    await writeCachedJson(url, data);
    return data;
  } catch (error) {
    if (attempt >= RETRY_LIMIT) {
      throw new Error(`Failed to fetch ${url}: ${error.message}`);
    }

    await sleep(250 * 2 ** (attempt - 1));
    return fetchJson(url, attempt + 1);
  }
}

const resourceUrl = (kind, idOrName) => `${API_ROOT}/${kind}/${idOrName}/`;

const pickLocalized = (entries, languages, valueKey = 'name') => {
  for (const language of languages) {
    const match = entries.find((entry) => entry.language?.name?.toLowerCase() === language.toLowerCase());
    if (match?.[valueKey]) return match[valueKey];
  }

  return null;
};

const normalizeFlavorText = (text) =>
  text
    .replaceAll('\n', '')
    .replaceAll('\f', '')
    .replace(/\s+/g, ' ')
    .trim();

const toMeters = (heightInDecimeters) => `${Number((heightInDecimeters / 10).toFixed(1))}m`;
const toKilograms = (weightInHectograms) => `${Number((weightInHectograms / 10).toFixed(1))}kg`;

const extractIdFromSpeciesUrl = (url) => Number(url.match(/pokemon-species\/(\d+)\//)?.[1]);

function flattenEvolutionChain(node, parentName = null, edges = []) {
  const currentId = extractIdFromSpeciesUrl(node.species.url);

  edges.push({
    id: currentId,
    previousId: parentName ? extractIdFromSpeciesUrl(parentName.url) : null,
    nextIds: node.evolves_to.map((child) => extractIdFromSpeciesUrl(child.species.url))
  });

  for (const child of node.evolves_to) {
    flattenEvolutionChain(child, node.species, edges);
  }

  return edges;
}

const evolutionCache = new Map();

async function getEvolutionMap(chainUrl) {
  if (evolutionCache.has(chainUrl)) {
    return evolutionCache.get(chainUrl);
  }

  const chain = await fetchJson(chainUrl);
  const entries = flattenEvolutionChain(chain.chain);
  const map = new Map(entries.map((entry) => [entry.id, entry]));
  evolutionCache.set(chainUrl, map);
  return map;
}

const abilityNameCache = new Map();

async function getAbilityName(abilityResource) {
  if (abilityNameCache.has(abilityResource.name)) {
    return abilityNameCache.get(abilityResource.name);
  }

  const data = await fetchJson(abilityResource.url);
  const name =
    pickLocalized(data.names, ['zh-hans', 'zh-hant', 'en']) ??
    abilityResource.name;

  abilityNameCache.set(abilityResource.name, name);
  return name;
}

async function getSpeciesNameById(id) {
  if (!id) return null;
  const species = await fetchJson(resourceUrl('pokemon-species', id));
  return pickLocalized(species.names, ['zh-Hans', 'zh-Hant', 'en']) ?? species.name;
}

function mapStats(stats) {
  const byName = new Map(stats.map((item) => [item.stat.name, Number(item.base_stat)]));
  const baseStats = {
    hp: byName.get('hp'),
    attack: byName.get('attack'),
    defense: byName.get('defense'),
    specialAttack: byName.get('special-attack'),
    specialDefense: byName.get('special-defense'),
    speed: byName.get('speed')
  };

  const values = Object.values(baseStats);
  if (values.some((value) => typeof value !== 'number' || Number.isNaN(value))) {
    throw new Error('Pokemon stats are incomplete');
  }

  return {
    ...baseStats,
    total: values.reduce((sum, value) => sum + value, 0)
  };
}

function mapDescription(species, name, types) {
  const flavorText =
    pickLocalized(species.flavor_text_entries, ['zh-hans', 'zh-hant'], 'flavor_text') ??
    pickLocalized(species.flavor_text_entries, ['en'], 'flavor_text');

  const cleaned = flavorText ? normalizeFlavorText(flavorText) : '';

  if (cleaned && /[\u4e00-\u9fff]/.test(cleaned)) {
    if (cleaned.length >= 80) {
      return cleaned.slice(0, 200);
    }

    const category = pickLocalized(species.genera, ['zh-hans', 'zh-hant'], 'genus') ?? '宝可梦';
    const typeText = types.length > 1 ? `${types.join('和')}属性` : `${types[0]}属性`;
    return `${cleaned}${name}是${typeText}${category}，全国图鉴编号为${species.id}。相关资料记录了它的外形、生态与战斗特点，适合用于图鉴展示、属性分析和匹配计算。`.slice(0, 200);
  }

  const category = pickLocalized(species.genera, ['zh-hans', 'zh-hant'], 'genus') ?? '宝可梦';
  const typeText = types.length > 1 ? `${types.join('和')}属性` : `${types[0]}属性`;

  return `${name}是${typeText}${category}，全国图鉴编号为${species.id}。它具有稳定的种族值结构和鲜明的生态特征，可作为训练家队伍中的重要伙伴。`;
}

async function mapAbilities(abilities) {
  const normal = [];
  const hidden = [];

  for (const item of abilities.sort((a, b) => a.slot - b.slot)) {
    const name = await getAbilityName(item.ability);
    if (item.is_hidden) {
      hidden.push(name);
    } else {
      normal.push(name);
    }
  }

  return { normal, hidden };
}

async function mapEvolution(species, id) {
  const evolutionMap = await getEvolutionMap(species.evolution_chain.url);
  const entry = evolutionMap.get(id) ?? { previousId: null, nextIds: [] };

  return {
    previous: await getSpeciesNameById(entry.previousId),
    next: await Promise.all(entry.nextIds.map((nextId) => getSpeciesNameById(nextId)))
  };
}

async function buildPokemon(id) {
  const [pokemon, species] = await Promise.all([
    fetchJson(resourceUrl('pokemon', id)),
    fetchJson(resourceUrl('pokemon-species', id))
  ]);

  const name = pickLocalized(species.names, ['zh-hans', 'zh-hant', 'en']) ?? species.name;
  const englishName = pickLocalized(species.names, ['en']) ?? pokemon.name;
  const japaneseName = pickLocalized(species.names, ['ja-hrkt', 'ja']) ?? name;
  const types = pokemon.types
    .sort((a, b) => a.slot - b.slot)
    .map((item) => TYPE_ZH[item.type.name] ?? item.type.name);

  return {
    id,
    name,
    englishName,
    japaneseName,
    stats: mapStats(pokemon.stats),
    basicInfo: {
      generation: GENERATION_ZH[species.generation.name] ?? species.generation.name,
      category: pickLocalized(species.genera, ['zh-hans', 'zh-hant'], 'genus') ?? '宝可梦',
      height: toMeters(pokemon.height),
      weight: toKilograms(pokemon.weight)
    },
    types,
    abilities: await mapAbilities(pokemon.abilities),
    description: mapDescription(species, name, types),
    evolution: await mapEvolution(species, id),
    image:
      pokemon.sprites?.other?.['official-artwork']?.front_default ??
      pokemon.sprites?.front_default ??
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`
  };
}

async function runPool(ids, worker) {
  const results = new Array(ids.length);
  let cursor = 0;

  async function next() {
    while (cursor < ids.length) {
      const currentIndex = cursor;
      cursor += 1;
      const id = ids[currentIndex];
      results[currentIndex] = await worker(id);

      if (id % 25 === 0 || id === TOTAL) {
        console.log(`Processed ${id}/${TOTAL}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => next()));
  return results;
}

async function main() {
  const ids = Array.from({ length: TOTAL }, (_, index) => index + 1);
  const pokemon = await runPool(ids, buildPokemon);

  await fs.writeFile(OUT_FILE, `${JSON.stringify(pokemon, null, 2)}\n`, 'utf-8');
  console.log(`Wrote ${pokemon.length} standardized Pokemon records to ${OUT_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
