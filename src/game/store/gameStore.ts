import { create } from 'zustand';
import { ALL_ICON_TYPES, IconType, Upgrade, UPGRADE_POOL } from '../constants/upgrades';
import { SkillInstance, SkillType, createSkillInstance } from '../constants/skills';

export type GamePhase = 'idle' | 'playing' | 'wave_end' | 'roulette' | 'upgrade' | 'game_over';

export interface CharacterStats {
  attackDamage: number;
  attackCooldown: number; // ms
  goldMultiplier: number;
}

export interface RouletteResult {
  slots: IconType[];
  dominantIcon: IconType;
}

interface GameState {
  // 게임 진행
  wave: number;
  gold: number;
  castleHp: number;
  maxCastleHp: number;
  score: number;
  gamePhase: GamePhase;
  enemiesKilledInWave: number;
  totalEnemiesInWave: number;

  // 룰렛
  rouletteCost: number;
  rouletteSpinCount: number;
  lastRouletteResult: RouletteResult | null;
  pendingUpgrades: Upgrade[];

  // 캐릭터 스탯
  character: CharacterStats;

  // 스킬
  acquiredSkills: SkillInstance[];
  appliedUpgradeIds: string[];

  // 액션
  addGold: (amount: number) => void;
  spendGold: (amount: number) => boolean;
  damageCastle: (amount: number) => void;
  killEnemy: (level: number) => void;
  enemyEscaped: () => void;
  spinRoulette: () => RouletteResult | null;
  proceedToUpgrade: () => void;
  selectUpgrade: (upgrade: Upgrade) => void;
  startWave: (totalEnemies: number) => void;
  waveComplete: () => void;
  openRoulette: () => void;
  closeRoulette: () => void;
  skipToNextWave: () => void;
  resetGame: () => void;
  updateSkillCooldowns: (skillType: SkillType, cooldownMs: number) => void;
}

const INITIAL_STATE = {
  wave: 1,
  gold: 20,
  castleHp: 20,
  maxCastleHp: 20,
  score: 0,
  gamePhase: 'playing' as GamePhase,
  enemiesKilledInWave: 0,
  totalEnemiesInWave: 0,
  rouletteCost: 20,
  rouletteSpinCount: 0,
  lastRouletteResult: null,
  pendingUpgrades: [],
  character: {
    attackDamage: 10,
    attackCooldown: 1000,
    goldMultiplier: 1,
  },
  acquiredSkills: [],
  appliedUpgradeIds: [],
};

export const useGameStore = create<GameState>((set, get) => ({
  ...INITIAL_STATE,

  addGold: (amount) =>
    set((state) => ({
      gold: state.gold + Math.floor(amount * state.character.goldMultiplier),
    })),

  spendGold: (amount) => {
    const { gold } = get();
    if (gold < amount) return false;
    set((state) => ({ gold: state.gold - amount }));
    return true;
  },

  damageCastle: (amount) =>
    set((state) => {
      const newHp = Math.max(0, state.castleHp - amount);
      return {
        castleHp: newHp,
        gamePhase: newHp <= 0 ? 'game_over' : state.gamePhase,
      };
    }),

  killEnemy: (level) => {
    const state = get();
    // 이미 웨이브가 완료되었거나 게임 중이 아니면 무시
    if (state.gamePhase !== 'playing') return;

    const goldGain = Math.floor(level * state.character.goldMultiplier);
    const newKilled = state.enemiesKilledInWave + 1;
    const isDone = newKilled >= state.totalEnemiesInWave && state.totalEnemiesInWave > 0;

    set((s) => ({
      gold: s.gold + goldGain,
      score: s.score + level * 10,
      enemiesKilledInWave: newKilled,
    }));

    if (isDone) {
      get().waveComplete();
    }
  },

  enemyEscaped: () => {
    const state = get();
    if (state.gamePhase !== 'playing') return;
    const newHp = Math.max(0, state.castleHp - 1);
    const newEscaped = state.enemiesKilledInWave + 1; // 탈출도 웨이브 카운트에 포함
    const isDone = newEscaped >= state.totalEnemiesInWave && state.totalEnemiesInWave > 0;

    set((s) => ({
      castleHp: newHp,
      enemiesKilledInWave: newEscaped,
      gamePhase: newHp <= 0 ? 'game_over' : s.gamePhase,
    }));

    if (isDone && newHp > 0) {
      get().waveComplete();
    }
  },

  spinRoulette: () => {
    const { gold, rouletteCost } = get();
    if (gold < rouletteCost) return null;

    const slots: IconType[] = Array.from({ length: 6 }, () => {
      const idx = Math.floor(Math.random() * ALL_ICON_TYPES.length);
      return ALL_ICON_TYPES[idx];
    });

    // 최빈값 계산
    const counts: Record<string, number> = {};
    slots.forEach((icon) => {
      counts[icon] = (counts[icon] ?? 0) + 1;
    });
    const dominantIcon = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as IconType;

    // 업그레이드 3개 선택 (미획득 우선)
    const { appliedUpgradeIds, acquiredSkills } = get();
    const pool = UPGRADE_POOL[dominantIcon];
    const acquiredSkillTypes = acquiredSkills.map((s) => s.type);

    // acquireSkill 중복 제거
    const available = pool.filter((u) => {
      if (u.effect.type === 'acquireSkill') {
        return !acquiredSkillTypes.includes(u.effect.skillType);
      }
      return true;
    });

    const shuffled = [...available].sort(() => Math.random() - 0.5);
    const pendingUpgrades = shuffled.slice(0, Math.min(3, shuffled.length));

    const result: RouletteResult = { slots, dominantIcon };

    set((s) => ({
      gold: s.gold - rouletteCost,
      rouletteCost: s.rouletteCost + 4,
      rouletteSpinCount: s.rouletteSpinCount + 1,
      lastRouletteResult: result,
      pendingUpgrades,
      // phase는 'roulette' 유지 → 사용자가 결과 확인 후 proceedToUpgrade 호출
    }));

    return result;
  },

  selectUpgrade: (upgrade) => {
    set((state) => {
      const newState = applyUpgrade(state, upgrade);
      return {
        ...newState,
        appliedUpgradeIds: [...state.appliedUpgradeIds, upgrade.id],
        pendingUpgrades: [],
        gamePhase: 'playing',
      };
    });
  },

  startWave: (totalEnemies) =>
    set({
      totalEnemiesInWave: totalEnemies,
      enemiesKilledInWave: 0,
      gamePhase: 'playing',
    }),

  waveComplete: () =>
    set((state) => ({
      wave: state.wave + 1,
      gamePhase: 'wave_end',
    })),

  proceedToUpgrade: () => set({ gamePhase: 'upgrade' }),

  openRoulette: () => set({ gamePhase: 'roulette' }),

  closeRoulette: () => set({ gamePhase: 'playing' }),

  skipToNextWave: () => set({ gamePhase: 'playing' }),

  resetGame: () => set({ ...INITIAL_STATE }),

  updateSkillCooldowns: (skillType, cooldownMs) =>
    set((state) => ({
      acquiredSkills: state.acquiredSkills.map((s) =>
        s.type === skillType ? { ...s, currentCooldown: cooldownMs } : s,
      ),
    })),
}));

function applyUpgrade(state: GameState, upgrade: Upgrade): Partial<GameState> {
  const { effect } = upgrade;

  switch (effect.type) {
    case 'acquireSkill': {
      const already = state.acquiredSkills.some((s) => s.type === effect.skillType);
      if (already) return {};
      return {
        acquiredSkills: [...state.acquiredSkills, createSkillInstance(effect.skillType)],
      };
    }
    case 'skillDamage': {
      return {
        acquiredSkills: state.acquiredSkills.map((s) =>
          s.type === effect.skillType ? { ...s, damage: Math.floor(s.damage * effect.multiplier) } : s,
        ),
      };
    }
    case 'skillCooldown': {
      return {
        acquiredSkills: state.acquiredSkills.map((s) =>
          s.type === effect.skillType
            ? { ...s, cooldown: Math.floor(s.cooldown * effect.multiplier) }
            : s,
        ),
      };
    }
    case 'skillRadius': {
      return {
        acquiredSkills: state.acquiredSkills.map((s) =>
          s.type === effect.skillType
            ? { ...s, radius: Math.floor(s.radius * effect.multiplier) }
            : s,
        ),
      };
    }
    case 'attackDamage': {
      return {
        character: {
          ...state.character,
          attackDamage: Math.floor(state.character.attackDamage * effect.multiplier),
        },
      };
    }
    case 'attackCooldown': {
      return {
        character: {
          ...state.character,
          attackCooldown: Math.floor(state.character.attackCooldown * effect.multiplier),
        },
      };
    }
    case 'goldMultiplier': {
      return {
        character: {
          ...state.character,
          goldMultiplier: state.character.goldMultiplier * effect.multiplier,
        },
      };
    }
    case 'instantGold': {
      return { gold: state.gold + effect.amount };
    }
    case 'rouletteCostReduction': {
      return { rouletteCost: Math.max(4, state.rouletteCost - effect.amount) };
    }
    default:
      return {};
  }
}
