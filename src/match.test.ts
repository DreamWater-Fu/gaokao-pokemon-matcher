import { describe, expect, it } from 'vitest';
import {
  calculateSimilarity,
  estimateTargetStatTotal,
  mapScoreVectorToPokemonStats
} from './calculateSimilarity';
import { buildUserVector, findTopMatches } from './findTopMatches';
import { MAPPING_MODES, buildMappedPokemonVector } from './mappingModes';
import pokemonData from './pokemon.json';
import validateScores from './validateScores';

describe('validateScores', () => {
  it('validates a correct UserScores object', () => {
    const scores = {
      chinese: 100,
      math: 120,
      english: 110,
      electives: [
        { subject: '物理', score: 90 },
        { subject: '化学', score: 80 },
        { subject: '生物', score: 70 }
      ]
    };

    expect(validateScores(scores)).toEqual({ valid: true });
  });
});

describe('buildUserVector', () => {
  it('sorts electives by the fixed elective order', () => {
    const scores = {
      chinese: 100,
      math: 120,
      english: 110,
      electives: [
        { subject: '生物', score: 70 },
        { subject: '物理', score: 90 },
        { subject: '化学', score: 80 }
      ]
    };

    expect(buildUserVector(scores)).toEqual([100, 120, 110, 90, 80, 70]);
  });
});

describe('calculateSimilarity', () => {
  it('keeps every mapped stat within 10 points of the original score', () => {
    const scoreVector = [120, 135, 128, 110, 118, 122];
    const mappedVector = mapScoreVectorToPokemonStats(scoreVector) as number[];

    mappedVector.forEach((value, index) => {
      expect(Math.abs(value - scoreVector[index])).toBeLessThanOrEqual(10);
    });
    expect(estimateTargetStatTotal(scoreVector)).toBeCloseTo(
      mappedVector.reduce((sum, value) => sum + value, 0),
      2
    );
  });

  it('keeps strong subjects visibly stronger after mapping', () => {
    const mappedVector = mapScoreVectorToPokemonStats([120, 135, 128, 110, 118, 122]) as number[];

    expect(mappedVector[1]).toBeGreaterThan(mappedVector[2]);
    expect(mappedVector[2]).toBeGreaterThan(mappedVector[0]);
  });

  it('penalizes same-shaped vectors when total stat strength is far away', () => {
    const scoreVector = [130, 145, 140, 95, 90, 88];
    const targetVector = mapScoreVectorToPokemonStats(scoreVector) as number[];
    const weakSameShapeVector = targetVector.map((value) => value * 0.68);

    expect(calculateSimilarity(scoreVector, targetVector)).toBeGreaterThan(
      calculateSimilarity(scoreVector, weakSameShapeVector)
    );
  });

  it('keeps a perfect subject near the top of the mapped stat vector', () => {
    const mappedVector = mapScoreVectorToPokemonStats([90, 150, 90, 60, 60, 60]) as number[];

    expect(mappedVector[1]).toBe(Math.max(...mappedVector));
    expect(Math.abs(mappedVector[1] - 150)).toBeLessThanOrEqual(10);
  });
});

describe('findTopMatches', () => {
  it('returns Top3 MatchResult objects from the 1025 local pokemon records by default', () => {
    const scores = {
      chinese: 120,
      math: 130,
      english: 110,
      electives: [
        { subject: '物理', score: 88 },
        { subject: '化学', score: 91 },
        { subject: '生物', score: 79 }
      ]
    };

    const results = findTopMatches(scores, pokemonData);

    expect(pokemonData).toHaveLength(1025);
    expect(results).toHaveLength(3);
    expect(results[0]).toHaveProperty('pokemon');
    expect(results[0]).toHaveProperty('similarity');
  });
});

describe('mapping modes', () => {
  it('uses the special attack mapping order when requested', () => {
    const pokemon = {
      stats: {
        hp: 1,
        attack: 2,
        defense: 3,
        specialAttack: 4,
        specialDefense: 5,
        speed: 6
      }
    };

    expect(buildMappedPokemonVector(pokemon, MAPPING_MODES.special)).toEqual([4, 5, 6, 1, 2, 3]);
  });
});
