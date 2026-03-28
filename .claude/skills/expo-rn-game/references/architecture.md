# 게임 아키텍처 설계

## 권장 파일 구조

```
src/
├── components/
│   ├── game/
│   │   ├── GameCanvas.jsx         # Skia 메인 캔버스
│   │   ├── EnemyRenderer.jsx      # 적 렌더링
│   │   ├── TowerRenderer.jsx      # 타워 렌더링
│   │   ├── ProjectileRenderer.jsx # 투사체 렌더링
│   │   └── ParticleSystem.jsx     # 파티클 이펙트
│   ├── ui/
│   │   ├── HUD.jsx                # HP, 골드, 웨이브 표시
│   │   ├── SkillCard.jsx          # 스킬 카드 UI
│   │   ├── RouletteWheel.jsx      # 룰렛 휠
│   │   └── TowerShop.jsx          # 타워 구매 UI
│   └── screens/
│       ├── GameScreen.jsx         # 메인 게임 화면
│       └── ResultScreen.jsx       # 결과 화면
├── hooks/
│   ├── useGameLoop.js             # useFrameCallback 기반 게임 루프
│   ├── useEnemySystem.js          # 적 스폰, 이동, 관리
│   ├── useProjectileSystem.js     # 투사체 생성, 이동, 충돌
│   ├── useTowerAI.js              # 타워 타겟팅, 사격 로직
│   └── useRoulette.js             # 룰렛 회전, 결과 계산
├── store/
│   └── gameStore.js               # Zustand 스토어
└── utils/
    ├── collision.js               # 충돌 감지 유틸 (worklet)
    ├── pathfinding.js             # 적 경로 계산
    └── skillEffects.js            # 스킬 효과 계산
```

## 스레드 분리 전략

```
┌─────────────────────────────────────────────────────────┐
│ UI 스레드 (Reanimated Worklet)                           │
│                                                          │
│  useFrameCallback → 매 프레임 (60fps)                    │
│  ├── SharedValue 읽기/쓰기 (적 위치, 투사체 위치)         │
│  ├── 충돌 감지 (circleCollision, rectCircleCollision)     │
│  └── 이벤트 발생 → runOnJS → JS 스레드                   │
│                                                          │
├─────────────────────────────────────────────────────────┤
│ JS 스레드                                                │
│                                                          │
│  Zustand 업데이트 (이벤트 기반)                          │
│  ├── 골드 증가 (적 사망 보상)                             │
│  ├── 웨이브 전환                                         │
│  └── 스킬 획득 / 타워 배치                               │
└─────────────────────────────────────────────────────────┘
```

## 적 엔티티 데이터 모델

```js
// 적 한 마리의 SharedValue 묶음
const createEnemyState = (id, startX, startY, path, config) => ({
  id:         useSharedValue(id),
  x:          useSharedValue(startX),
  y:          useSharedValue(startY),
  hp:         useSharedValue(config.maxHp),
  maxHp:      config.maxHp,         // 변하지 않으므로 일반 값
  speed:      useSharedValue(config.speed),
  radius:     useSharedValue(config.radius),
  goldReward: useSharedValue(config.goldReward),
  isAlive:    useSharedValue(true),
  pathX:      path.map((p) => p.x), // 경로는 변하지 않으므로 일반 배열
  pathY:      path.map((p) => p.y),
  pathIndex:  useSharedValue(0),
});
```

## 투사체 풀링 (성능 최적화)

새 투사체를 매번 생성하면 메모리 할당/해제가 반복된다. 고정 크기 풀을 미리 만들고 재사용한다.

```js
// hooks/useProjectilePool.js
import { useSharedValue } from 'react-native-reanimated';
import { useRef } from 'react';

const POOL_SIZE = 50;

export const useProjectilePool = () => {
  const pool = useRef(
    Array.from({ length: POOL_SIZE }, () => ({
      x:        useSharedValue(0),
      y:        useSharedValue(0),
      vx:       useSharedValue(0),
      vy:       useSharedValue(0),
      damage:   useSharedValue(0),
      radius:   useSharedValue(5),
      isActive: useSharedValue(false),
    }))
  );

  const getProjectile = () => {
    // 비활성 투사체 재사용
    return pool.current.find((p) => !p.isActive.value) ?? null;
  };

  const fireProjectile = ({ fromX, fromY, vx, vy, damage }) => {
    const proj = getProjectile();
    if (!proj) return; // 풀 소진 시 스킵

    proj.x.value = fromX;
    proj.y.value = fromY;
    proj.vx.value = vx;
    proj.vy.value = vy;
    proj.damage.value = damage;
    proj.isActive.value = true;
  };

  return { pool: pool.current, fireProjectile };
};
```

## 게임 화면 레이아웃 구조

```jsx
// screens/GameScreen.jsx
export const GameScreen = () => {
  const gamePhase = useGameStore((s) => s.gamePhase);
  const { pool: projectiles, fireProjectile } = useProjectilePool();
  const enemies = useEnemySystem();

  // 게임 루프 + 타워 AI 실행
  useGameLoop({ enemies, projectiles, onEnemyKilled, onEnemyReached });
  useTowerAI({ towers, enemies, onFireProjectile: fireProjectile });

  return (
    <View style={{ flex: 1 }}>
      {/* 1. 정적 배경 (거의 안 바뀜) */}
      <BackgroundCanvas style={StyleSheet.absoluteFill} />

      {/* 2. 동적 게임 오브젝트 (매 프레임) */}
      <GestureDetector gesture={tapGesture}>
        <Canvas style={StyleSheet.absoluteFill}>
          <EnemyRenderer enemies={enemies} />
          <ProjectileRenderer projectiles={projectiles} />
          <TowerRenderer towers={towers} />
          <ParticleSystem />
        </Canvas>
      </GestureDetector>

      {/* 3. HUD (골드, 웨이브, 생명력) */}
      <HUD style={StyleSheet.absoluteFill} />

      {/* 4. 오버레이 (페이즈 기반) */}
      {gamePhase === 'roulette'  && <RouletteOverlay />}
      {gamePhase === 'game_over' && <GameOverScreen />}
    </View>
  );
};
```

## 적 경로 시스템

```js
// utils/pathfinding.js

// 미리 정의된 웨이포인트 경로
export const GAME_PATH = [
  { x: 0,   y: 300 },
  { x: 100, y: 300 },
  { x: 100, y: 150 },
  { x: 300, y: 150 },
  { x: 300, y: 500 },
  { x: 400, y: 500 },
];

// 경로상 다음 웨이포인트 방향 계산 (worklet 호환)
export const getDirectionToWaypoint = (x, y, targetX, targetY) => {
  'worklet';
  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return { dx: 0, dy: 0, dist: 0 };
  return { dx: dx / dist, dy: dy / dist, dist };
};
```
