export type UserScores = {
  chinese: number;
  math: number;
  english: number;
  electives: {
    subject: string;
    score: number;
  }[];
};

export type Pokemon = {
  id: number;
  name: string;
  englishName: string;
  japaneseName: string;
  image: string;
  stats: {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
    total: number;
  };
  basicInfo: {
    generation: string;
    category: string;
    height: string;
    weight: string;
  };
  types: string[];
  abilities: {
    normal: string[];
    hidden?: string[];
  };
  description: string;
  evolution: {
    previous: string | null;
    next: string[];
  };
};

export type MatchResult = {
  pokemon: Pokemon;
  similarity: number;
};
