export const MAPPING_MODES = {
  physical: 'physical',
  special: 'special'
};

export const DEFAULT_MAPPING_MODE = MAPPING_MODES.physical;

export const mappingModeOptions = [
  { value: MAPPING_MODES.physical, label: '物攻型' },
  { value: MAPPING_MODES.special, label: '特攻型' }
];

export const statOrderByMappingMode = {
  [MAPPING_MODES.physical]: ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'],
  [MAPPING_MODES.special]: ['specialAttack', 'specialDefense', 'speed', 'hp', 'attack', 'defense']
};

export const statMetaByKey = {
  hp: { statLabel: 'HP', color: '#ef4444' },
  attack: { statLabel: 'Attack', color: '#f97316' },
  defense: { statLabel: 'Defence', color: '#eab308' },
  specialAttack: { statLabel: 'SpeAtk', color: '#0ea5e9' },
  specialDefense: { statLabel: 'SpeDef', color: '#22c55e' },
  speed: { statLabel: 'Speed', color: '#8b5cf6' }
};

export function getStatOrder(mappingMode = DEFAULT_MAPPING_MODE) {
  return statOrderByMappingMode[mappingMode] ?? statOrderByMappingMode[DEFAULT_MAPPING_MODE];
}

export function buildMappedPokemonVector(pokemon, mappingMode = DEFAULT_MAPPING_MODE) {
  return getStatOrder(mappingMode).map((key) => pokemon.stats[key]);
}
