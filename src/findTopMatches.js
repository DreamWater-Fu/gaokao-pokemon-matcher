import calculateSimilarity from './calculateSimilarity';
import { MATCH_RESULT_LIMIT } from './constants';
import getSortedElectiveScores from './getSortedElectiveScores';
import { DEFAULT_MAPPING_MODE, buildMappedPokemonVector } from './mappingModes';

export function buildUserVector(userScores) {
  return [
    userScores.chinese,
    userScores.math,
    userScores.english,
    ...getSortedElectiveScores(userScores.electives)
  ];
}

export function buildPokemonVector(pokemon) {
  return [
    pokemon.stats.hp,
    pokemon.stats.attack,
    pokemon.stats.defense,
    pokemon.stats.specialAttack,
    pokemon.stats.specialDefense,
    pokemon.stats.speed
  ];
}

export function findTopMatches(
  userScores,
  pokemons,
  limit = MATCH_RESULT_LIMIT,
  mappingMode = DEFAULT_MAPPING_MODE
) {
  const userVector = buildUserVector(userScores);

  return pokemons
    .map((pokemon) => ({
      pokemon,
      similarity: calculateSimilarity(userVector, buildMappedPokemonVector(pokemon, mappingMode))
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

export default findTopMatches;
