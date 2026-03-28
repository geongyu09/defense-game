# Reanimated 4 - 게임 루프 & 타워 AI

## 핵심 개념: Worklet

`'worklet'` 디렉티브를 선언한 함수는 UI 스레드에서 직접 실행된다. 게임 루프 안의 모든 로직은 worklet이어야 60fps를 유지할 수 있다.

```js
const updateEnemyPosition = (x, y, speed) => {
  'worklet';
  return {
    x: x + Math.cos(0) * speed,
    y: y + speed,
  };
};
```

## useFrameCallback — 게임 루프의 핵심

매 프레임마다 호출되는 콜백으로, 게임 루프를 구현하는 핵심 훅이다.

```jsx
import { useFrameCallback, useSharedValue, useCallback } from 'react-native-reanimated';

export const useGameLoop = () => {
  const isRunning = useSharedValue(true);

  // useCallback 메모이제이션 — 공식 권장사항
  const frameCallback = useCallback((frameInfo) => {
    'worklet';

    // 첫 프레임(timeSincePreviousFrame === null)은 스킵
    if (!frameInfo.timeSincePreviousFrame || !isRunning.value) return;

    // delta time (ms → seconds). 프레임 독립적 이동에 반드시 사용
    const delta = frameInfo.timeSincePreviousFrame / 1000;

    // 여기서 게임 로직 실행:
    // - 적 이동
    // - 투사체 이동
    // - 충돌 감지
    // - 스폰 타이머

  }, [isRunning]);

  const loop = useFrameCallback(frameCallback);

  return {
    start:  () => loop.setActive(true),
    stop:   () => loop.setActive(false),
    pause:  () => { isRunning.value = false; },
    resume: () => { isRunning.value = true; },
  };
};
```

## FrameInfo 타입

```ts
type FrameInfo = {
  timestamp: number;                    // 현재 프레임 시스템 시간 (ms)
  timeSincePreviousFrame: number | null; // 이전 프레임 간격 (ms), 첫 프레임은 null
  timeSinceFirstFrame: number;           // 첫 프레임부터 경과 시간 (ms)
};
```

## 완전한 게임 루프 구현 (타워 디펜스)

```jsx
// hooks/useGameLoop.js
import { useFrameCallback, useSharedValue, useCallback } from 'react-native-reanimated';
import { runOnJS } from 'react-native-reanimated';

export const useGameLoop = ({ enemies, projectiles, towers, onEnemyKilled, onEnemyReached }) => {
  const isPaused = useSharedValue(false);

  const tick = useCallback((frameInfo) => {
    'worklet';
    if (isPaused.value || !frameInfo.timeSincePreviousFrame) return;

    const delta = frameInfo.timeSincePreviousFrame / 1000; // seconds

    // 1. 적 이동 (경로 추적)
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive.value) continue;

      const targetX = enemy.pathX[enemy.pathIndex.value];
      const targetY = enemy.pathY[enemy.pathIndex.value];
      const dx = targetX - enemy.x.value;
      const dy = targetY - enemy.y.value;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 5) {
        enemy.pathIndex.value += 1;
        if (enemy.pathIndex.value >= enemy.pathX.length) {
          enemy.isAlive.value = false;
          runOnJS(onEnemyReached)(enemy.id.value); // JS 스레드: 생명력 감소
        }
      } else {
        const speed = enemy.speed.value * delta;
        enemy.x.value += (dx / dist) * speed;
        enemy.y.value += (dy / dist) * speed;
      }
    }

    // 2. 투사체 이동 및 충돌
    for (let i = 0; i < projectiles.length; i++) {
      const proj = projectiles[i];
      if (!proj.isActive.value) continue;

      proj.x.value += proj.vx.value * delta;
      proj.y.value += proj.vy.value * delta;

      // 화면 밖 제거
      if (proj.x.value < -50 || proj.x.value > 500 ||
          proj.y.value < -50 || proj.y.value > 1000) {
        proj.isActive.value = false;
        continue;
      }

      // 적과 충돌 체크 (원형 충돌)
      for (let j = 0; j < enemies.length; j++) {
        const enemy = enemies[j];
        if (!enemy.isAlive.value) continue;

        const dx = proj.x.value - enemy.x.value;
        const dy = proj.y.value - enemy.y.value;
        const distSq = dx * dx + dy * dy;
        const hitRadius = proj.radius.value + enemy.radius.value;

        if (distSq < hitRadius * hitRadius) {
          proj.isActive.value = false;
          enemy.hp.value -= proj.damage.value;

          if (enemy.hp.value <= 0) {
            enemy.isAlive.value = false;
            runOnJS(onEnemyKilled)(enemy.id.value, enemy.goldReward.value); // JS 스레드: 골드 추가
          }
          break;
        }
      }
    }
  }, [enemies, projectiles, onEnemyKilled, onEnemyReached]);

  const loop = useFrameCallback(tick);

  return {
    pause:  () => { isPaused.value = true; },
    resume: () => { isPaused.value = false; },
    stop:   () => loop.setActive(false),
    start:  () => loop.setActive(true),
  };
};
```

## 타워 AI (자동 타겟팅 & 사격)

```jsx
// hooks/useTowerAI.js
import { useFrameCallback, useSharedValue, useCallback } from 'react-native-reanimated';
import { runOnJS } from 'react-native-reanimated';

export const useTowerAI = ({ towers, enemies, onFireProjectile }) => {
  const lastFireTimes = useSharedValue(new Array(towers.length).fill(0));

  const tick = useCallback((frameInfo) => {
    'worklet';
    const now = frameInfo.timestamp;

    for (let i = 0; i < towers.length; i++) {
      const tower = towers[i];
      const cooldown = 1000 / tower.attackSpeed.value; // ms

      if (now - lastFireTimes.value[i] < cooldown) continue;

      // 사거리 안 가장 가까운 적 찾기
      let target = null;
      let minDistSq = tower.range.value * tower.range.value;

      for (let j = 0; j < enemies.length; j++) {
        const enemy = enemies[j];
        if (!enemy.isAlive.value) continue;

        const dx = tower.x - enemy.x.value;
        const dy = tower.y - enemy.y.value;
        const distSq = dx * dx + dy * dy;

        if (distSq < minDistSq) {
          minDistSq = distSq;
          target = enemy;
        }
      }

      if (target) {
        // 쿨다운 갱신 (불변 복사 필수)
        lastFireTimes.value = lastFireTimes.value.map((t, idx) =>
          idx === i ? now : t
        );

        // 발사 방향 계산
        const dx = target.x.value - tower.x;
        const dy = target.y.value - tower.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = tower.projectileSpeed.value;

        // 투사체 생성은 JS 스레드에서 (React state 변경 필요)
        runOnJS(onFireProjectile)({
          fromX: tower.x,
          fromY: tower.y,
          vx: (dx / dist) * speed,
          vy: (dy / dist) * speed,
          damage: tower.damage.value,
        });
      }
    }
  }, [towers, enemies, onFireProjectile]);

  useFrameCallback(tick);
};
```

## 충돌 감지 유틸 (Matter.js 없이)

단순한 충돌은 Matter.js 없이 직접 구현하는 것이 더 가볍다.

```js
// utils/collision.js

// 원형 충돌 (적 vs 투사체)
export const circleCollision = (ax, ay, ar, bx, by, br) => {
  'worklet';
  const dx = ax - bx;
  const dy = ay - by;
  return (dx * dx + dy * dy) < (ar + br) * (ar + br);
};

// 사각형 vs 원 충돌
export const rectCircleCollision = (rx, ry, rw, rh, cx, cy, cr) => {
  'worklet';
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return (dx * dx + dy * dy) < (cr * cr);
};
```

## 애니메이션 헬퍼

```jsx
import { withTiming, withSpring, withSequence, Easing } from 'react-native-reanimated';

// 적 사망 페이드 아웃
const fadeOut = (opacityValue) => {
  opacityValue.value = withTiming(0, {
    duration: 300,
    easing: Easing.out(Easing.quad),
  });
};

// 타워 업그레이드 바운스 효과
const bounceEffect = (scaleValue) => {
  scaleValue.value = withSequence(
    withSpring(1.3, { damping: 4 }),
    withSpring(1.0, { damping: 8 }),
  );
};
```

## delta time 정규화 (iOS 버그 대응)

iOS에서 제스처 중 `useFrameCallback`이 예상보다 빠르게 호출되는 버그가 있다. delta에 캡을 씌워 방어한다.

```js
const tick = (frameInfo) => {
  'worklet';
  const delta = frameInfo.timeSincePreviousFrame ?? 16;
  // 최대 50ms로 캡 (20fps 이하에서 게임이 비정상적으로 빨라지는 것 방지)
  const normalizedDelta = Math.min(delta, 50);

  enemy.x.value += enemy.speed.value * (normalizedDelta / 1000);
};
```
