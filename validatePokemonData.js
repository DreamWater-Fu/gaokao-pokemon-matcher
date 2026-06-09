#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const DATA_FILE = path.resolve(process.cwd(), 'src', 'pokemon.json');
const EXPECTED_COUNT = 1025;
const REQUIRED_TOP_KEYS = [
  'id',
  'name',
  'englishName',
  'japaneseName',
  'stats',
  'basicInfo',
  'types',
  'abilities',
  'description',
  'evolution',
  'image'
];
const STAT_KEYS = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed', 'total'];
const VECTOR_STAT_KEYS = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];

const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const errors = [];
const seenIds = new Set();
let fixedStatCount = 0;
let descriptionCount = 0;

const assert = (condition, message) => {
  if (!condition) errors.push(message);
};

assert(Array.isArray(data), 'pokemon.json must be an array');
assert(data.length === EXPECTED_COUNT, `pokemon.json must contain ${EXPECTED_COUNT} records, got ${data.length}`);

for (const pokemon of data) {
  for (const key of REQUIRED_TOP_KEYS) {
    assert(Object.hasOwn(pokemon, key), `#${pokemon.id} missing top-level key: ${key}`);
  }

  assert(Number.isInteger(pokemon.id) && pokemon.id >= 1 && pokemon.id <= EXPECTED_COUNT, `Invalid id: ${pokemon.id}`);
  assert(!seenIds.has(pokemon.id), `Duplicate id: ${pokemon.id}`);
  seenIds.add(pokemon.id);
  assert(typeof pokemon.name === 'string' && pokemon.name.length > 0, `#${pokemon.id} missing Chinese name`);
  assert(typeof pokemon.englishName === 'string' && pokemon.englishName.length > 0, `#${pokemon.id} missing English name`);
  assert(typeof pokemon.japaneseName === 'string' && pokemon.japaneseName.length > 0, `#${pokemon.id} missing Japanese name`);

  for (const key of STAT_KEYS) {
    assert(typeof pokemon.stats?.[key] === 'number', `#${pokemon.id} invalid stat: ${key}`);
  }

  const calculatedTotal = VECTOR_STAT_KEYS.reduce((sum, key) => sum + pokemon.stats[key], 0);
  assert(pokemon.stats.total === calculatedTotal, `#${pokemon.id} total mismatch`);
  fixedStatCount += 1;

  assert(typeof pokemon.basicInfo?.generation === 'string' && pokemon.basicInfo.generation.length > 0, `#${pokemon.id} missing generation`);
  assert(typeof pokemon.basicInfo?.category === 'string' && pokemon.basicInfo.category.length > 0, `#${pokemon.id} missing category`);
  assert(typeof pokemon.basicInfo?.height === 'string' && pokemon.basicInfo.height.length > 0, `#${pokemon.id} missing height`);
  assert(typeof pokemon.basicInfo?.weight === 'string' && pokemon.basicInfo.weight.length > 0, `#${pokemon.id} missing weight`);

  assert(Array.isArray(pokemon.types) && pokemon.types.length >= 1 && pokemon.types.length <= 2, `#${pokemon.id} invalid types`);
  assert(Array.isArray(pokemon.abilities?.normal) && pokemon.abilities.normal.length > 0, `#${pokemon.id} missing normal abilities`);
  assert(pokemon.abilities.hidden === undefined || Array.isArray(pokemon.abilities.hidden), `#${pokemon.id} invalid hidden abilities`);

  assert(typeof pokemon.description === 'string' && pokemon.description.length > 0, `#${pokemon.id} missing description`);
  descriptionCount += pokemon.description ? 1 : 0;

  assert(Object.hasOwn(pokemon.evolution ?? {}, 'previous'), `#${pokemon.id} missing evolution.previous`);
  assert(Array.isArray(pokemon.evolution?.next), `#${pokemon.id} missing evolution.next`);
  assert(typeof pokemon.image === 'string' && pokemon.image.length > 0, `#${pokemon.id} missing image`);
}

for (let id = 1; id <= EXPECTED_COUNT; id += 1) {
  assert(seenIds.has(id), `Missing id: ${id}`);
}

if (errors.length > 0) {
  console.error(`Pokemon data validation failed with ${errors.length} errors.`);
  for (const error of errors.slice(0, 50)) {
    console.error(`- ${error}`);
  }
  process.exitCode = 1;
} else {
  console.log('Pokemon data validation passed.');
  console.log(`records=${data.length}`);
  console.log(`statRecords=${fixedStatCount}`);
  console.log(`descriptions=${descriptionCount}`);
  console.log(`newTopLevelFields=8`);
  console.log(`newStatsFields=1`);
}
