# Zustand - 게임 상태 관리

Zustand는 게임의 **비전투 상태**를 관리한다. 매 프레임 바뀌는 값(적 위치, 투사체)은 `useSharedValue`로 관리한다.

## 언제 무엇을 사용하나

| 데이터 | 저장 위치 | 이유 |
|--------|---------|------|
| 적 X/Y 위치 | `useSharedValue` | 매 프레임 변경, UI 스레드 필요 |
| 투사체 위치 | `useSharedValue` | 매 프레임 변경, UI 스레드 필요 |
| 골드, 웨이브 번호 | Zustand | 이벤트 기반 변경, React re-render 허용 |
| 스킬 목록, 타워 정보 | Zustand | 이벤트 기반 변경, React re-render 허용 |
| 게임 페이즈 | Zustand | 화면 전환에 사용, React re-render 필요 |

## 게임 상태 스토어 설계

```js
// store/gameStore.js
import { create } from 'zustand';

const SKILLS = {
  RAPID_FIRE:      { id: 'rapid_fire',      name: '빠른 사격',  description: '공격 속도 +30%',      rarity: 'common' },
  PIERCE_SHOT:     { id: 'pierce_shot',     name: '관통 사격',  description: '투사체가 적을 관통',    rarity: 'rare' },
  CHAIN_LIGHTNING: { id: 'chain_lightning', name: '연쇄 번개',  description: '전기가 3명에게 연쇄',   rarity: 'epic' },
  TIME_WARP:       { id: 'time_warp',       name: '시간 왜곡',  description: '적 이동 속도 -50%',    rarity: 'legendary' },
};

const TOWER_COSTS = {
  basic:  50,
  sniper: 120,
  splash: 200,
};

export const useGameStore = create((set, get) => ({
  // 게임 진행 상태
  wave: 1,
  gold: 100,
  lives: 20,
  score: 0,
  gamePhase: 'idle', // 'idle' | 'wave' | 'roulette' | 'game_over'

  // 스킬 시스템
  acquiredSkills: [],
  roulettePool: Object.values(SKILLS),

  // 타워 시스템
  towers: [],
  selectedTowerType: 'basic',

  // 통계
  enemiesKilled: 0,

  // ── 액션 ──

  startWave: () => set((state) => ({
    gamePhase: 'wave',
    wave: state.wave + 1,
  })),

  endWave: () => set({ gamePhase: 'roulette' }),

  addGold: (amount) => set((state) => ({ gold: state.gold + amount })),

  spendGold: (amount) => set((state) => ({
    gold: Math.max(0, state.gold - amount),
  })),

  loseLife: (amount = 1) => set((state) => {
    const newLives = state.lives - amount;
    return {
      lives: newLives,
      gamePhase: newLives <= 0 ? 'game_over' : state.gamePhase,
    };
  }),

  placeTower: ({ x, y }) => {
    const { gold, selectedTowerType } = get();
    const cost = TOWER_COSTS[selectedTowerType] ?? 50;
    if (gold < cost) return;

    set((state) => ({
      towers: [...state.towers, {
        id: Date.now(),
        type: selectedTowerType,
        x,
        y,
        level: 1,
        skills: [],
      }],
      gold: state.gold - cost,
    }));
  },

  acquireSkill: (skillId) => {
    const skill = SKILLS[skillId.toUpperCase()];
    if (!skill) return;

    set((state) => ({
      acquiredSkills: [...state.acquiredSkills, skill],
      gamePhase: 'idle', // 스킬 획득 후 다음 웨이브 대기
    }));
  },

  applySkillToTower: (towerId, skillId) => set((state) => ({
    towers: state.towers.map((tower) =>
      tower.id === towerId
        ? { ...tower, skills: [...tower.skills, skillId] }
        : tower
    ),
  })),

  incrementKills: () => set((state) => ({
    enemiesKilled: state.enemiesKilled + 1,
    score: state.score + 10,
  })),

  resetGame: () => set({
    wave: 1,
    gold: 100,
    lives: 20,
    score: 0,
    gamePhase: 'idle',
    acquiredSkills: [],
    towers: [],
    enemiesKilled: 0,
  }),
}));
```

## 선택적 구독 (성능 최적화)

```jsx
// ❌ 잘못된 방법: 전체 스토어 구독 → 아무 상태나 바뀌면 리렌더 발생
const { wave, gold, towers } = useGameStore();

// ✅ 올바른 방법: 필요한 값만 선택적으로 구독
const wave   = useGameStore((state) => state.wave);
const gold   = useGameStore((state) => state.gold);
const towers = useGameStore((state) => state.towers);

// ✅ 액션도 개별 구독 (함수는 참조가 안정적이라 리렌더 안 일어남)
const placeTower = useGameStore((state) => state.placeTower);
```

## gamePhase 기반 화면 전환

```jsx
const GameScreen = () => {
  const gamePhase = useGameStore((state) => state.gamePhase);

  return (
    <View style={{ flex: 1 }}>
      <GameCanvas />

      {gamePhase === 'roulette' && <RouletteOverlay />}
      {gamePhase === 'game_over' && <GameOverScreen />}
    </View>
  );
};
```

## runOnJS로 Zustand 업데이트 (worklet → JS 스레드)

```jsx
import { runOnJS } from 'react-native-reanimated';

// Zustand 액션을 worklet에서 호출하는 패턴
const GameComponent = () => {
  const addGold   = useGameStore((s) => s.addGold);
  const loseLife  = useGameStore((s) => s.loseLife);

  const tick = useCallback((frameInfo) => {
    'worklet';
    // ...

    if (enemy.hp.value <= 0) {
      enemy.isAlive.value = false;
      runOnJS(addGold)(enemy.goldReward.value); // ← runOnJS 필수
    }

    if (enemy.reachedBase) {
      runOnJS(loseLife)(1); // ← runOnJS 필수
    }
  }, [addGold, loseLife]);
};
```

## zustand devtools (개발 환경)

```js
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export const useGameStore = create(
  devtools((set, get) => ({
    // ... 상태 및 액션
  }), { name: 'GameStore' })
);
```
