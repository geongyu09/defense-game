import { useRef, useCallback } from 'react';
import { makeMutable } from 'react-native-reanimated';
import { EnemyEntity } from '../types';
import { getEnemyConfig, WAVE_ENEMY_CONFIGS } from '../constants/enemies';

const MAX_ENEMIES = 30;

const createEnemyPool = (): EnemyEntity[] =>
  Array.from({ length: MAX_ENEMIES }, (_, i) => ({
    id: makeMutable(i),
    x: makeMutable(0),
    y: makeMutable(-100),
    hp: makeMutable(0),
    maxHp: makeMutable(10),
    speed: makeMutable(0),
    level: makeMutable(1),
    goldReward: makeMutable(1),
    isAlive: makeMutable(false),
    radius: makeMutable(16),
  }));

export const useEnemySystem = (screenWidth: number) => {
  const pool = useRef<EnemyEntity[]>(createEnemyPool()).current;
  const spawnQueue = useRef<{ level: number; delay: number }[]>([]);
  const spawnTimer = useRef(0);

  const spawnEnemy = useCallback(
    (level: number) => {
      const inactive = pool.find((e) => !e.isAlive.value);
      if (!inactive) return;

      const config = getEnemyConfig(level);
      const margin = config.radius + 10;
      const spawnX = margin + Math.random() * (screenWidth - margin * 2);

      inactive.x.value = spawnX;
      inactive.y.value = -config.radius;
      inactive.hp.value = config.maxHp;
      inactive.maxHp.value = config.maxHp;
      inactive.speed.value = config.speed;
      inactive.level.value = level;
      inactive.goldReward.value = config.goldReward;
      inactive.radius.value = config.radius;
      inactive.isAlive.value = true;
    },
    [pool, screenWidth],
  );

  const prepareWave = useCallback(
    (wave: number) => {
      const configs = WAVE_ENEMY_CONFIGS(wave);
      const queue: { level: number; delay: number }[] = [];
      let delay = 0;
      let total = 0;
      configs.forEach(({ level, count }) => {
        for (let i = 0; i < count; i++) {
          queue.push({ level, delay });
          delay += 800 + Math.random() * 400;
          total += 1;
        }
      });
      spawnQueue.current = queue;
      spawnTimer.current = 0;
      return total;
    },
    [],
  );

  const updateSpawnTimer = useCallback(
    (deltaMs: number) => {
      if (spawnQueue.current.length === 0) return;
      spawnTimer.current += deltaMs;
      while (
        spawnQueue.current.length > 0 &&
        spawnTimer.current >= spawnQueue.current[0].delay
      ) {
        const next = spawnQueue.current.shift()!;
        spawnEnemy(next.level);
      }
    },
    [spawnEnemy],
  );

  const resetPool = useCallback(() => {
    pool.forEach((e) => {
      e.isAlive.value = false;
    });
    spawnQueue.current = [];
    spawnTimer.current = 0;
  }, [pool]);

  return { pool, prepareWave, updateSpawnTimer, resetPool };
};
