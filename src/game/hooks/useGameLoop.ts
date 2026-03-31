import { useCallback } from 'react';
import { useFrameCallback, runOnJS } from 'react-native-reanimated';
import { EnemyEntity, ProjectileEntity, SkillEffectEntity } from '../types';
import { SkillInstance } from '../constants/skills';

interface GameLoopParams {
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  skillEffects: SkillEffectEntity[];
  attackElapsed: { value: number };
  skillElapsed: { value: Record<string, number> };
  screenHeight: number;
  characterX: number;
  characterY: number;
  attackDamage: number;
  attackCooldown: number;
  acquiredSkills: SkillInstance[];
  onEnemyKilled: (level: number) => void;
  onCastleDamaged: () => void;
  onSpawnTick: (deltaMs: number) => void;
  isPlaying: boolean;
}

const circleCollide = (
  ax: number, ay: number, ar: number,
  bx: number, by: number, br: number,
): boolean => {
  'worklet';
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy < (ar + br) * (ar + br);
};

export const useGameLoop = ({
  enemies,
  projectiles,
  skillEffects,
  attackElapsed,
  skillElapsed,
  screenHeight,
  characterX,
  characterY,
  attackDamage,
  attackCooldown,
  acquiredSkills,
  onEnemyKilled,
  onCastleDamaged,
  onSpawnTick,
  isPlaying,
}: GameLoopParams) => {
  const tick = useCallback(
    (frameInfo: { timeSincePreviousFrame: number | null }) => {
      'worklet';
      if (!isPlaying) return;

      const rawDelta = frameInfo.timeSincePreviousFrame ?? 16;
      const delta = Math.min(rawDelta, 50) / 1000;
      const deltaMs = delta * 1000;

      runOnJS(onSpawnTick)(deltaMs);

      // ── 적 이동 ──
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isAlive.value) continue;
        e.y.value += e.speed.value * delta;

        if (e.y.value > screenHeight + e.radius.value) {
          e.isAlive.value = false;
          runOnJS(onCastleDamaged)();
        }
      }

      // ── 기본 공격 ──
      attackElapsed.value += deltaMs;
      if (attackElapsed.value >= attackCooldown) {
        attackElapsed.value = 0;
        let targetIdx = -1;
        let minY = Infinity;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.isAlive.value && e.y.value < minY) {
            minY = e.y.value;
            targetIdx = i;
          }
        }
        if (targetIdx >= 0) {
          const target = enemies[targetIdx];
          for (let j = 0; j < projectiles.length; j++) {
            const p = projectiles[j];
            if (!p.isActive.value) {
              p.x.value = characterX;
              p.y.value = characterY;
              p.targetX.value = target.x.value;
              p.targetY.value = target.y.value;
              p.damage.value = attackDamage;
              p.isActive.value = true;
              break;
            }
          }
        }
      }

      // ── 스킬 자동 발동 ──
      for (let s = 0; s < acquiredSkills.length; s++) {
        const skill = acquiredSkills[s];
        const key = skill.type;
        const current = skillElapsed.value[key] ?? 0;
        const next = current + deltaMs;

        if (next >= skill.cooldown) {
          skillElapsed.value = { ...skillElapsed.value, [key]: 0 };

          if (skill.radius > 0) {
            // 광역 스킬: 이펙트 생성
            for (let ef = 0; ef < skillEffects.length; ef++) {
              const effect = skillEffects[ef];
              if (!effect.isActive.value) {
                effect.x.value = characterX;
                effect.y.value = characterY - 100;
                effect.radius.value = 10;
                effect.maxRadius.value = skill.radius;
                effect.damage.value = skill.damage;
                effect.alpha.value = 0.8;
                effect.color.value = skill.color;
                effect.isActive.value = true;
                break;
              }
            }
          } else {
            // 단일 대상: 가장 위 적에게 즉시 피해
            for (let i = 0; i < enemies.length; i++) {
              const e = enemies[i];
              if (!e.isAlive.value) continue;
              e.hp.value -= skill.damage;
              if (e.hp.value <= 0) {
                e.isAlive.value = false;
                const lvl = e.level.value;
                runOnJS(onEnemyKilled)(lvl);
              }
              break;
            }
          }
        } else {
          skillElapsed.value = { ...skillElapsed.value, [key]: next };
        }
      }

      // ── 투사체 이동 + 충돌 ──
      for (let pi = 0; pi < projectiles.length; pi++) {
        const p = projectiles[pi];
        if (!p.isActive.value) continue;

        const dx = p.targetX.value - p.x.value;
        const dy = p.targetY.value - p.y.value;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 8) {
          p.isActive.value = false;
          continue;
        }

        const spd = p.speed.value * delta;
        p.x.value += (dx / dist) * spd;
        p.y.value += (dy / dist) * spd;

        if (p.y.value < -20 || p.y.value > screenHeight + 20) {
          p.isActive.value = false;
          continue;
        }

        for (let ei = 0; ei < enemies.length; ei++) {
          const e = enemies[ei];
          if (!e.isAlive.value) continue;
          if (circleCollide(p.x.value, p.y.value, p.radius, e.x.value, e.y.value, e.radius.value)) {
            e.hp.value -= p.damage.value;
            p.isActive.value = false;
            if (e.hp.value <= 0) {
              e.isAlive.value = false;
              const lvl = e.level.value;
              runOnJS(onEnemyKilled)(lvl);
            }
            break;
          }
        }
      }

      // ── 스킬 이펙트 확산 + 지속 피해 ──
      for (let fi = 0; fi < skillEffects.length; fi++) {
        const fx = skillEffects[fi];
        if (!fx.isActive.value) continue;

        fx.radius.value += 150 * delta;
        fx.alpha.value -= 0.6 * delta;

        if (fx.alpha.value <= 0 || fx.radius.value >= fx.maxRadius.value) {
          fx.isActive.value = false;
          fx.alpha.value = 0;
          continue;
        }

        for (let ei = 0; ei < enemies.length; ei++) {
          const e = enemies[ei];
          if (!e.isAlive.value) continue;
          if (circleCollide(fx.x.value, fx.y.value, fx.radius.value, e.x.value, e.y.value, e.radius.value)) {
            e.hp.value -= fx.damage.value * delta;
            if (e.hp.value <= 0) {
              e.isAlive.value = false;
              const lvl = e.level.value;
              runOnJS(onEnemyKilled)(lvl);
            }
          }
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      isPlaying,
      enemies,
      projectiles,
      skillEffects,
      attackElapsed,
      skillElapsed,
      screenHeight,
      characterX,
      characterY,
      attackDamage,
      attackCooldown,
      acquiredSkills,
    ],
  );

  useFrameCallback(tick);
};
