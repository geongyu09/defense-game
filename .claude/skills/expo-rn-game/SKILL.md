---
name: expo-rn-game
description: Expo + React Native Skia + Reanimated 4 + Gesture Handler + Zustand 기반의 모바일 앱 게임 개발 가이드. 타워 디펜스, 룰렛 뽑기, 퍼즐, 아케이드 등 다양한 장르의 2D 모바일 게임을 만들 때 반드시 이 스킬을 사용하라. 사용자가 "React Native 게임", "Expo 게임 만들기", "Skia 게임", "모바일 게임 개발", "타워 디펜스", "룰렛 시스템", "게임 루프", "useFrameCallback", "SharedValue 애니메이션" 등을 언급할 때 즉시 트리거한다.
---

# Expo + React Native 게임 개발 스킬

Expo + React Native Skia + Reanimated 4 + Gesture Handler + Zustand 스택으로 모바일 게임을 구축하는 완전한 가이드다.

## 기술 스택 역할 분리 (핵심 원칙)

이 스택의 핵심은 **어느 스레드에서 무엇을 처리하느냐**다:

| 레이어 | 라이브러리 | 담당 | 스레드 |
|--------|-----------|------|--------|
| 렌더링 | React Native Skia | GPU 가속 2D 그래픽 | GPU |
| 게임 루프/애니메이션 | Reanimated 4 | 60fps 루프, 실시간 위치 | UI Thread |
| 제스처 | Gesture Handler | 터치, 스와이프, 탭 | UI Thread |
| 게임 메타 상태 | Zustand | 웨이브, 골드, 스킬, 점수 | JS Thread |

**절대 규칙:**
- 매 프레임 바뀌는 값 (적 위치, 투사체) → `useSharedValue` (UI 스레드)
- 게임 이벤트 결과 (골드 획득, 웨이브 종료) → `runOnJS` → Zustand (JS 스레드)
- Skia 컴포넌트의 동적 props → SharedValue를 직접 전달 (bridge 없이 동작)

---

## 빠른 시작 체크리스트

새 게임 프로젝트를 시작할 때 순서대로 따른다:

1. **프로젝트 세팅** → `references/setup.md` 참고
2. **게임 캔버스 구성** → `references/rendering.md` 참고
3. **게임 루프 구현** → `references/game-loop.md` 참고
4. **터치/제스처 연동** → `references/gestures.md` 참고
5. **상태 관리 설계** → `references/state.md` 참고
6. **아키텍처 정리** → `references/architecture.md` 참고
7. **성능 최적화** → `references/optimization.md` 참고

---

## 핵심 패턴 요약

### Skia + Reanimated 연동 (가장 중요한 패턴)

```jsx
import { useSharedValue } from 'react-native-reanimated';
import { Canvas, Circle } from '@shopify/react-native-skia';

// SharedValue를 Skia props에 직접 전달 → bridge 없이 UI 스레드에서 렌더링
const EnemySprite = ({ startX, startY }) => {
  const x = useSharedValue(startX);
  const y = useSharedValue(startY);

  return (
    <Canvas style={{ flex: 1 }}>
      <Circle cx={x} cy={y} r={15} color="crimson" />
    </Canvas>
  );
};
```

### UI → JS 스레드 브릿지 (runOnJS)

```jsx
import { runOnJS } from 'react-native-reanimated';

// worklet 안에서 Zustand 업데이트가 필요할 때
const tick = (frameInfo) => {
  'worklet';
  if (enemy.hp.value <= 0) {
    enemy.isAlive.value = false;
    // Zustand는 JS 스레드 → runOnJS 필수
    runOnJS(onEnemyKilled)(enemy.id.value, enemy.goldReward.value);
  }
};
```

### 제스처 + Reanimated + Skia 삼각 연동

```jsx
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue, withDecay, runOnJS } from 'react-native-reanimated';
import { Canvas, Group } from '@shopify/react-native-skia';

const RouletteWheel = ({ onSpinComplete }) => {
  const rotation = useSharedValue(0);

  const panGesture = useMemo(() =>
    Gesture.Pan()
      .onUpdate((e) => { 'worklet'; rotation.value += e.changeY * 0.01; })
      .onEnd((e) => {
        'worklet';
        rotation.value = withDecay(
          { velocity: e.velocityY * 0.005, deceleration: 0.997 },
          (finished) => { 'worklet'; if (finished) runOnJS(onSpinComplete)(rotation.value); }
        );
      }),
  [rotation, onSpinComplete]);

  return (
    <GestureDetector gesture={panGesture}>
      <Canvas style={{ width: 300, height: 300 }}>
        <Group transform={[{ rotate: rotation }]} origin={{ x: 150, y: 150 }}>
          {/* 룰렛 세그먼트 */}
        </Group>
      </Canvas>
    </GestureDetector>
  );
};
```

---

## 게임 장르별 주요 참고 파일

| 게임 장르 | 핵심 시스템 | 참고 파일 |
|---------|-----------|---------|
| 타워 디펜스 | 게임 루프, 적 이동, 충돌 | `game-loop.md`, `architecture.md` |
| 룰렛/뽑기 | Pan 제스처, withDecay | `gestures.md`, `rendering.md` |
| 퍼즐/보드게임 | Tap 제스처, 상태 관리 | `gestures.md`, `state.md` |
| 아케이드 | 게임 루프, 파티클 이펙트 | `game-loop.md`, `rendering.md` |

---

## 버전 요구사항 (2025 기준)

```json
{
  "react-native": ">=0.79",
  "react": ">=19",
  "@shopify/react-native-skia": ">=2.0.0",
  "react-native-reanimated": ">=4.0.0",
  "react-native-gesture-handler": ">=2.0.0",
  "expo": ">=52"
}
```

> React Native < 0.79라면 `@shopify/react-native-skia@1.12.4 이하`를 사용해야 한다.

---

## 자주 발생하는 실수

1. **worklet 안에서 Zustand 직접 호출** → `runOnJS`로 감싸야 한다
2. **제스처 객체를 매 렌더마다 재생성** → `useMemo`로 메모이제이션 필수
3. **프레임 콜백을 useCallback 없이 작성** → Reanimated 공식 권장사항 위반
4. **Reanimated 3.x API 사용** → `runOnUI`, `scheduleOnRuntime`은 `react-native-worklets`로 이동됨
5. **delta time 무시** → 프레임 독립적 이동을 위해 `timeSincePreviousFrame / 1000`을 반드시 곱한다

---

## 레퍼런스 파일 목록

- [setup.md](references/setup.md) — 프로젝트 초기 세팅, 패키지 설치, babel 설정
- [rendering.md](references/rendering.md) — Skia Canvas, 드로잉 컴포넌트, 스프라이트, 파티클
- [game-loop.md](references/game-loop.md) — useFrameCallback, 게임 루프, 타워 AI, 충돌 감지
- [gestures.md](references/gestures.md) — Tap/Pan 제스처, 룰렛 스핀, 타워 배치
- [state.md](references/state.md) — Zustand 스토어 설계, 선택적 구독
- [architecture.md](references/architecture.md) — 파일 구조, 스레드 분리 전략
- [optimization.md](references/optimization.md) — 성능 최적화, 알려진 이슈
