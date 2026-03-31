import { SkillType } from './skills';

export type IconType = SkillType | 'hero' | 'gold';

export type UpgradeEffect =
  | { type: 'acquireSkill'; skillType: SkillType }
  | { type: 'skillDamage'; skillType: SkillType; multiplier: number }
  | { type: 'skillCooldown'; skillType: SkillType; multiplier: number }
  | { type: 'skillRadius'; skillType: SkillType; multiplier: number }
  | { type: 'attackDamage'; multiplier: number }
  | { type: 'attackCooldown'; multiplier: number }
  | { type: 'goldMultiplier'; multiplier: number }
  | { type: 'instantGold'; amount: number }
  | { type: 'rouletteCostReduction'; amount: number };

export interface Upgrade {
  id: string;
  iconType: IconType;
  name: string;
  description: string;
  effect: UpgradeEffect;
}

export const UPGRADE_POOL: Record<IconType, Upgrade[]> = {
  fire: [
    {
      id: 'fire_acquire',
      iconType: 'fire',
      name: '화염구 습득',
      description: '화염구 스킬을 획득합니다 (쿨타임 3초, 광역 피해)',
      effect: { type: 'acquireSkill', skillType: 'fire' },
    },
    {
      id: 'fire_damage_1',
      iconType: 'fire',
      name: '화염 강화 I',
      description: '화염구 데미지 +30%',
      effect: { type: 'skillDamage', skillType: 'fire', multiplier: 1.3 },
    },
    {
      id: 'fire_damage_2',
      iconType: 'fire',
      name: '화염 강화 II',
      description: '화염구 데미지 +50%',
      effect: { type: 'skillDamage', skillType: 'fire', multiplier: 1.5 },
    },
    {
      id: 'fire_radius',
      iconType: 'fire',
      name: '광역 화염',
      description: '화염구 폭발 반경 +40%',
      effect: { type: 'skillRadius', skillType: 'fire', multiplier: 1.4 },
    },
    {
      id: 'fire_cooldown',
      iconType: 'fire',
      name: '속전속결',
      description: '화염구 쿨타임 -25%',
      effect: { type: 'skillCooldown', skillType: 'fire', multiplier: 0.75 },
    },
  ],
  ice: [
    {
      id: 'ice_acquire',
      iconType: 'ice',
      name: '냉기 화살 습득',
      description: '냉기 화살 스킬을 획득합니다 (쿨타임 2초, 단일 피해)',
      effect: { type: 'acquireSkill', skillType: 'ice' },
    },
    {
      id: 'ice_damage_1',
      iconType: 'ice',
      name: '냉기 강화 I',
      description: '냉기 화살 데미지 +30%',
      effect: { type: 'skillDamage', skillType: 'ice', multiplier: 1.3 },
    },
    {
      id: 'ice_damage_2',
      iconType: 'ice',
      name: '냉기 강화 II',
      description: '냉기 화살 데미지 +50%',
      effect: { type: 'skillDamage', skillType: 'ice', multiplier: 1.5 },
    },
    {
      id: 'ice_cooldown',
      iconType: 'ice',
      name: '급속 냉각',
      description: '냉기 화살 쿨타임 -30%',
      effect: { type: 'skillCooldown', skillType: 'ice', multiplier: 0.7 },
    },
    {
      id: 'ice_multi',
      iconType: 'ice',
      name: '연속 냉기',
      description: '냉기 화살 데미지 +20%, 쿨타임 -20%',
      effect: { type: 'skillDamage', skillType: 'ice', multiplier: 1.2 },
    },
  ],
  thunder: [
    {
      id: 'thunder_acquire',
      iconType: 'thunder',
      name: '번개 습득',
      description: '번개 스킬을 획득합니다 (쿨타임 4초, 강력한 피해)',
      effect: { type: 'acquireSkill', skillType: 'thunder' },
    },
    {
      id: 'thunder_damage_1',
      iconType: 'thunder',
      name: '번개 강화 I',
      description: '번개 데미지 +40%',
      effect: { type: 'skillDamage', skillType: 'thunder', multiplier: 1.4 },
    },
    {
      id: 'thunder_damage_2',
      iconType: 'thunder',
      name: '번개 강화 II',
      description: '번개 데미지 +60%',
      effect: { type: 'skillDamage', skillType: 'thunder', multiplier: 1.6 },
    },
    {
      id: 'thunder_radius',
      iconType: 'thunder',
      name: '방전',
      description: '번개 충격파 범위 +50%',
      effect: { type: 'skillRadius', skillType: 'thunder', multiplier: 1.5 },
    },
    {
      id: 'thunder_cooldown',
      iconType: 'thunder',
      name: '폭풍의 눈',
      description: '번개 쿨타임 -20%',
      effect: { type: 'skillCooldown', skillType: 'thunder', multiplier: 0.8 },
    },
  ],
  tornado: [
    {
      id: 'tornado_acquire',
      iconType: 'tornado',
      name: '회오리 습득',
      description: '회오리 스킬을 획득합니다 (쿨타임 5초, 넓은 범위)',
      effect: { type: 'acquireSkill', skillType: 'tornado' },
    },
    {
      id: 'tornado_damage_1',
      iconType: 'tornado',
      name: '회오리 강화 I',
      description: '회오리 데미지 +30%',
      effect: { type: 'skillDamage', skillType: 'tornado', multiplier: 1.3 },
    },
    {
      id: 'tornado_radius',
      iconType: 'tornado',
      name: '대형 회오리',
      description: '회오리 범위 +25%',
      effect: { type: 'skillRadius', skillType: 'tornado', multiplier: 1.25 },
    },
    {
      id: 'tornado_cooldown',
      iconType: 'tornado',
      name: '폭풍 가속',
      description: '회오리 쿨타임 -25%',
      effect: { type: 'skillCooldown', skillType: 'tornado', multiplier: 0.75 },
    },
    {
      id: 'tornado_multi',
      iconType: 'tornado',
      name: '폭풍의 분노',
      description: '회오리 데미지 +20%, 범위 +20%',
      effect: { type: 'skillDamage', skillType: 'tornado', multiplier: 1.2 },
    },
  ],
  hero: [
    {
      id: 'hero_attack_damage_1',
      iconType: 'hero',
      name: '날카로운 검',
      description: '기본 공격 데미지 +20%',
      effect: { type: 'attackDamage', multiplier: 1.2 },
    },
    {
      id: 'hero_attack_damage_2',
      iconType: 'hero',
      name: '맹타',
      description: '기본 공격 데미지 +40%',
      effect: { type: 'attackDamage', multiplier: 1.4 },
    },
    {
      id: 'hero_attack_speed_1',
      iconType: 'hero',
      name: '빠른 손',
      description: '공격 속도 +20% (쿨타임 감소)',
      effect: { type: 'attackCooldown', multiplier: 0.8 },
    },
    {
      id: 'hero_attack_speed_2',
      iconType: 'hero',
      name: '신속',
      description: '공격 속도 +35%',
      effect: { type: 'attackCooldown', multiplier: 0.65 },
    },
    {
      id: 'hero_combo',
      iconType: 'hero',
      name: '전사의 의지',
      description: '기본 공격 데미지 +15%, 속도 +15%',
      effect: { type: 'attackDamage', multiplier: 1.15 },
    },
  ],
  gold: [
    {
      id: 'gold_instant_30',
      iconType: 'gold',
      name: '황금 비',
      description: '즉시 골드 +30 획득',
      effect: { type: 'instantGold', amount: 30 },
    },
    {
      id: 'gold_instant_60',
      iconType: 'gold',
      name: '보물 상자',
      description: '즉시 골드 +60 획득',
      effect: { type: 'instantGold', amount: 60 },
    },
    {
      id: 'gold_multiplier_1',
      iconType: 'gold',
      name: '탐욕의 손',
      description: '골드 획득량 +25%',
      effect: { type: 'goldMultiplier', multiplier: 1.25 },
    },
    {
      id: 'gold_multiplier_2',
      iconType: 'gold',
      name: '황금의 손',
      description: '골드 획득량 +50%',
      effect: { type: 'goldMultiplier', multiplier: 1.5 },
    },
    {
      id: 'gold_roulette_discount',
      iconType: 'gold',
      name: '행운의 룰렛',
      description: '룰렛 비용 -4 감소',
      effect: { type: 'rouletteCostReduction', amount: 4 },
    },
  ],
};

export const ICON_LABELS: Record<IconType, string> = {
  fire: '🔥',
  ice: '❄️',
  thunder: '⚡',
  tornado: '🌪️',
  hero: '⚔️',
  gold: '💰',
};

export const ICON_COLORS: Record<IconType, string> = {
  fire: '#FF4500',
  ice: '#00BFFF',
  thunder: '#FFD700',
  tornado: '#9370DB',
  hero: '#FF8C00',
  gold: '#FFD700',
};

export const ALL_ICON_TYPES: IconType[] = ['fire', 'ice', 'thunder', 'tornado', 'hero', 'gold'];
