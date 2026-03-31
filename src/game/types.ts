import { SharedValue } from 'react-native-reanimated';

export interface EnemyEntity {
  id: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  hp: SharedValue<number>;
  maxHp: SharedValue<number>;
  speed: SharedValue<number>;
  level: SharedValue<number>;
  goldReward: SharedValue<number>;
  isAlive: SharedValue<boolean>;
  radius: SharedValue<number>;
}

export interface ProjectileEntity {
  id: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  targetX: SharedValue<number>;
  targetY: SharedValue<number>;
  speed: SharedValue<number>;
  damage: SharedValue<number>;
  isActive: SharedValue<boolean>;
  radius: number; // 고정값, 변하지 않음
}

export interface SkillEffectEntity {
  id: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  radius: SharedValue<number>;
  maxRadius: SharedValue<number>;
  damage: SharedValue<number>;
  alpha: SharedValue<number>;
  isActive: SharedValue<boolean>;
  color: SharedValue<string>;
}
