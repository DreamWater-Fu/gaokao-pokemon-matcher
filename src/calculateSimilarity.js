import { VECTOR_LENGTH } from './constants';

const MAX_ALLOWED_MAPPING_ERROR = 10;

const SCORE_TO_STAT_ANCHORS = [
  [0, 0],
  [60, 60],
  [90, 90],
  [120, 120],
  [135, 140],
  [150, 160]
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const interpolate = (value, anchors) => {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];

  if (value <= first[0]) return first[1];
  if (value >= last[0]) return last[1];

  const upperIndex = anchors.findIndex(([anchorValue]) => value <= anchorValue);
  const lower = anchors[upperIndex - 1];
  const upper = anchors[upperIndex];
  const ratio = (value - lower[0]) / (upper[0] - lower[0]);

  return lower[1] + (upper[1] - lower[1]) * ratio;
};

const cosineSimilarity = (a, b) => {
  const dot = a.reduce((sum, value, index) => sum + value * b[index], 0);
  const lengthA = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  const lengthB = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0));

  if (lengthA === 0 || lengthB === 0) return 0;

  return dot / (lengthA * lengthB);
};

const sumVector = (vector) => vector.reduce((sum, value) => sum + value, 0);

const getProportions = (vector) => {
  const total = sumVector(vector);

  if (total === 0) return vector.map(() => 0);

  return vector.map((value) => value / total);
};

const correctLargeMappingError = (mappedValue, score) => {
  const diff = mappedValue - score;

  if (Math.abs(diff) <= MAX_ALLOWED_MAPPING_ERROR) return mappedValue;

  return score + Math.sign(diff) * MAX_ALLOWED_MAPPING_ERROR;
};

const scoreToTargetStat = (score) => {
  const boundedScore = clamp(score, 0, 150);
  const mappedValue = interpolate(boundedScore, SCORE_TO_STAT_ANCHORS);

  return correctLargeMappingError(mappedValue, boundedScore);
};

export function mapScoreVectorToPokemonStats(userVector) {
  if (userVector.length !== VECTOR_LENGTH) {
    throw new Error('mapScoreVectorToPokemonStats requires a vector of length 6');
  }

  return userVector.map((score) => Number(scoreToTargetStat(score).toFixed(2)));
}

export function estimateTargetStatTotal(userVector) {
  if (userVector.length !== VECTOR_LENGTH) {
    throw new Error('estimateTargetStatTotal requires a vector of length 6');
  }

  return sumVector(mapScoreVectorToPokemonStats(userVector));
}

const calculateDimensionScore = (targetVector, pokemonVector) => {
  const scores = targetVector.map((targetValue, index) => {
    const diff = Math.abs(targetValue - pokemonVector[index]);

    return Math.max(0, 1 - Math.pow(diff / 120, 1.15));
  });

  return sumVector(scores) / VECTOR_LENGTH;
};

const calculateStructureScore = (targetVector, pokemonVector) => {
  const targetProportions = getProportions(targetVector);
  const pokemonProportions = getProportions(pokemonVector);
  const distance = targetProportions.reduce(
    (sum, value, index) => sum + Math.abs(value - pokemonProportions[index]),
    0
  );

  return Math.max(0, 1 - distance / 1.2);
};

const calculateTotalScore = (targetTotal, pokemonTotal) => {
  const diff = Math.abs(targetTotal - pokemonTotal);

  return Math.exp(-Math.pow(diff / 110, 2));
};

const getRank = (vector, index) =>
  [...vector.keys()]
    .sort((a, b) => vector[b] - vector[a])
    .indexOf(index);

const calculateValidationMultiplier = (targetVector, pokemonVector, targetTotal) => {
  const pokemonTotal = sumVector(pokemonVector);
  const totalDiff = Math.abs(targetTotal - pokemonTotal);
  const targetAverage = targetTotal / VECTOR_LENGTH;
  const topTargetIndex = targetVector.indexOf(Math.max(...targetVector));
  const bottomTargetIndex = targetVector.indexOf(Math.min(...targetVector));
  let multiplier = 1;

  if (totalDiff > 130) {
    multiplier *= 0.78;
  } else if (totalDiff > 90) {
    multiplier *= 0.9;
  }

  if (targetVector[topTargetIndex] - targetAverage > 10) {
    const pokemonRank = getRank(pokemonVector, topTargetIndex);

    if (pokemonRank >= 4) {
      multiplier *= 0.84;
    } else if (pokemonRank >= 3) {
      multiplier *= 0.92;
    }
  }

  if (targetAverage - targetVector[bottomTargetIndex] > 8) {
    const pokemonRank = getRank(pokemonVector, bottomTargetIndex);

    if (pokemonRank <= 1) {
      multiplier *= 0.94;
    }
  }

  return multiplier;
};

export function calculateSimilarity(userVector, pokemonVector) {
  if (userVector.length !== VECTOR_LENGTH || pokemonVector.length !== VECTOR_LENGTH) {
    throw new Error('calculateSimilarity requires vectors of length 6');
  }

  const targetVector = mapScoreVectorToPokemonStats(userVector);
  const targetTotal = estimateTargetStatTotal(userVector);
  const dimensionScore = calculateDimensionScore(targetVector, pokemonVector);
  const structureScore = calculateStructureScore(targetVector, pokemonVector);
  const totalScore = calculateTotalScore(targetTotal, sumVector(pokemonVector));
  const validationMultiplier = calculateValidationMultiplier(
    targetVector,
    pokemonVector,
    targetTotal
  );
  const similarity =
    (dimensionScore * 0.4 + structureScore * 0.4 + totalScore * 0.2) *
    validationMultiplier;

  return Number((clamp(similarity, 0, 1) * 100).toFixed(2));
}

export const __testing = {
  calculateStructureScore,
  calculateTotalScore,
  cosineSimilarity,
  scoreToTargetStat
};

export default calculateSimilarity;
