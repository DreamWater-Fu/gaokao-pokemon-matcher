import type { Pokemon } from '../types';

const defaultFields = {
  englishName: '',
  japaneseName: '',
  image: '',
  basicInfo: {
    generation: '',
    category: '',
    height: '',
    weight: ''
  },
  types: [],
  abilities: {
    normal: [],
    hidden: []
  },
  description: '',
  evolution: {
    previous: null,
    next: []
  }
};

export const samplePokemons: Pokemon[] = [
  {
    ...defaultFields,
    id: 1,
    name: 'Testmon-Exact',
    stats: {
      hp: 0,
      attack: 0,
      defense: 0,
      specialAttack: 0,
      specialDefense: 0,
      speed: 0,
      total: 0
    }
  },
  {
    ...defaultFields,
    id: 2,
    name: 'Fastmon',
    stats: {
      hp: 50,
      attack: 60,
      defense: 40,
      specialAttack: 80,
      specialDefense: 30,
      speed: 120,
      total: 380
    }
  }
];

export default samplePokemons;
