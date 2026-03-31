export type SkillType = 'fire' | 'ice' | 'thunder' | 'tornado';

export interface SkillConfig {
  type: SkillType;
  name: string;
  cooldown: number; // ms
  damage: number;
  radius: number; // 범위 (0이면 단일 대상)
  duration: number; // 이펙트 지속시간 ms
  color: string;
  description: string;
}

export const SKILL_CONFIGS: Record<SkillType, SkillConfig> = {
  fire: {
    type: 'fire',
    name: '화염구',
    cooldown: 3000,
    damage: 30,
    radius: 60,
    duration: 500,
    color: '#FF4500',
    description: '광역 화염 피해',
  },
  ice: {
    type: 'ice',
    name: '냉기 화살',
    cooldown: 2000,
    damage: 15,
    radius: 0,
    duration: 800,
    color: '#00BFFF',
    description: '단일 냉기 피해',
  },
  thunder: {
    type: 'thunder',
    name: '번개',
    cooldown: 4000,
    damage: 50,
    radius: 40,
    duration: 300,
    color: '#FFD700',
    description: '강력한 번개 피해',
  },
  tornado: {
    type: 'tornado',
    name: '회오리',
    cooldown: 5000,
    damage: 20,
    radius: 80,
    duration: 1500,
    color: '#9370DB',
    description: '넓은 범위 지속 피해',
  },
};

export interface SkillInstance extends SkillConfig {
  currentCooldown: number; // 현재 남은 쿨타임 (ms) - Zustand용 표시
  level: number;
}

export const createSkillInstance = (type: SkillType): SkillInstance => ({
  ...SKILL_CONFIGS[type],
  currentCooldown: 0,
  level: 1,
});
