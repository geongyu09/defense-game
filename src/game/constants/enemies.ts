export interface EnemyConfig {
  level: number;
  maxHp: number;
  speed: number; // px/s
  radius: number;
  goldReward: number;
  color: string;
}

export const getEnemyConfig = (level: number): EnemyConfig => ({
  level,
  maxHp: level * 10,
  speed: 50 + level * 5,
  radius: 12 + Math.min(level * 1.5, 20),
  goldReward: level,
  color: getLevelColor(level),
});

const getLevelColor = (level: number): string => {
  if (level <= 3) return '#5cb85c';
  if (level <= 6) return '#f0ad4e';
  if (level <= 10) return '#d9534f';
  return '#9b59b6';
};

export const WAVE_ENEMY_CONFIGS = (wave: number): { level: number; count: number }[] => {
  const baseCount = 3 + wave * 2;
  if (wave <= 2) {
    return [{ level: 1, count: baseCount }];
  }
  if (wave <= 5) {
    return [
      { level: Math.floor(wave / 2), count: Math.floor(baseCount * 0.6) },
      { level: wave, count: Math.floor(baseCount * 0.4) },
    ];
  }
  return [
    { level: Math.floor(wave / 3), count: Math.floor(baseCount * 0.4) },
    { level: Math.floor(wave / 2), count: Math.floor(baseCount * 0.4) },
    { level: wave, count: Math.floor(baseCount * 0.2) },
  ];
};
