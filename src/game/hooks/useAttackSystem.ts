import { useRef } from 'react';
import { makeMutable } from 'react-native-reanimated';
import { ProjectileEntity, SkillEffectEntity } from '../types';

const PROJECTILE_POOL_SIZE = 50;
const SKILL_EFFECT_POOL_SIZE = 20;

const createProjectilePool = (): ProjectileEntity[] =>
  Array.from({ length: PROJECTILE_POOL_SIZE }, (_, i) => ({
    id: makeMutable(i),
    x: makeMutable(0),
    y: makeMutable(0),
    targetX: makeMutable(0),
    targetY: makeMutable(0),
    speed: makeMutable(1200),
    damage: makeMutable(0),
    isActive: makeMutable(false),
    radius: 6, // 고정
  }));

const createSkillEffectPool = (): SkillEffectEntity[] =>
  Array.from({ length: SKILL_EFFECT_POOL_SIZE }, (_, i) => ({
    id: makeMutable(i),
    x: makeMutable(0),
    y: makeMutable(0),
    radius: makeMutable(0),
    maxRadius: makeMutable(80),
    damage: makeMutable(0),
    alpha: makeMutable(0),
    isActive: makeMutable(false),
    color: makeMutable('#FF4500'),
  }));

export const useAttackSystem = () => {
  const projectilePool = useRef<ProjectileEntity[]>(createProjectilePool()).current;
  const skillEffectPool = useRef<SkillEffectEntity[]>(createSkillEffectPool()).current;
  const attackElapsed = useRef(makeMutable(0)).current;
  const skillElapsed = useRef(makeMutable<Record<string, number>>({})).current;

  return {
    projectilePool,
    skillEffectPool,
    attackElapsed,
    skillElapsed,
  };
};
