# Gesture Handler - 터치 & 인터랙션

Gesture Handler + Reanimated의 통합은 UI 스레드에서 직접 실행되므로 60-120fps의 부드러운 인터랙션이 보장된다.

## Tap Gesture — 타워 배치

```jsx
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { useMemo } from 'react';

const useTowerPlacement = (onPlaceTower) => {
  // useMemo로 제스처 메모이제이션 — 공식 권장사항
  const tapGesture = useMemo(() =>
    Gesture.Tap()
      .onEnd((event) => {
        'worklet';
        // Zustand 업데이트는 JS 스레드에서 해야 하므로 runOnJS 사용
        runOnJS(onPlaceTower)({ x: event.x, y: event.y });
      }),
  [onPlaceTower]);

  return tapGesture;
};

const GameBoard = () => {
  const { placeTower } = useGameStore((s) => s.placeTower);
  const tapGesture = useTowerPlacement(placeTower);

  return (
    <GestureDetector gesture={tapGesture}>
      <Canvas style={{ flex: 1 }}>
        {/* 게임 캔버스 */}
      </Canvas>
    </GestureDetector>
  );
};
```

## Pan Gesture — 룰렛 스핀

`withDecay`로 손을 뗀 후 자연스러운 관성 감속을 구현한다.

```jsx
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue, withDecay, runOnJS } from 'react-native-reanimated';
import { useMemo, useCallback } from 'react';

const useRouletteGesture = (onSpinComplete) => {
  const rotation = useSharedValue(0);
  const isSpinning = useSharedValue(false);

  const panGesture = useMemo(() =>
    Gesture.Pan()
      .onUpdate((event) => {
        'worklet';
        if (isSpinning.value) return;
        rotation.value += event.changeY * 0.5;
      })
      .onEnd((event) => {
        'worklet';
        if (isSpinning.value) return;
        isSpinning.value = true;

        rotation.value = withDecay(
          {
            velocity: event.velocityY * 2,
            deceleration: 0.998,
            clamp: [rotation.value, rotation.value + Math.PI * 10], // 최대 5바퀴
          },
          (finished) => {
            'worklet';
            if (finished) {
              isSpinning.value = false;
              runOnJS(onSpinComplete)(rotation.value % (Math.PI * 2));
            }
          }
        );
      }),
  [rotation, isSpinning, onSpinComplete]);

  return { rotation, panGesture };
};
```

## 완전한 룰렛 휠 컴포넌트

```jsx
// components/ui/RouletteWheel.jsx
import React, { useMemo, useCallback } from 'react';
import { Canvas, Path, Skia, Group, Circle } from '@shopify/react-native-skia';
import { useSharedValue, withDecay, runOnJS } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

const SKILL_SEGMENTS = [
  { id: 'rapid_fire',       label: '빠른 사격',  color: '#4CAF50', rarity: 'common' },
  { id: 'pierce_shot',      label: '관통 사격',  color: '#2196F3', rarity: 'rare' },
  { id: 'chain_lightning',  label: '연쇄 번개',  color: '#9C27B0', rarity: 'epic' },
  { id: 'time_warp',        label: '시간 왜곡',  color: '#FF9800', rarity: 'legendary' },
  { id: 'rapid_fire',       label: '빠른 사격',  color: '#4CAF50', rarity: 'common' },
  { id: 'multi_shot',       label: '다중 사격',  color: '#4CAF50', rarity: 'common' },
  { id: 'pierce_shot',      label: '관통 사격',  color: '#2196F3', rarity: 'rare' },
  { id: 'slow_field',       label: '슬로우 필드', color: '#2196F3', rarity: 'rare' },
];

const WHEEL_SIZE = 300;
const CENTER = WHEEL_SIZE / 2;
const RADIUS = CENTER - 10;

export const RouletteWheel = ({ onSkillSelected }) => {
  const rotation = useSharedValue(0);
  const isSpinning = useSharedValue(false);
  const segmentAngle = (Math.PI * 2) / SKILL_SEGMENTS.length;

  // 세그먼트 경로 — 마운트 시 한 번만 생성
  const segmentPaths = useMemo(() =>
    SKILL_SEGMENTS.map((_, index) => {
      const startAngle = index * segmentAngle - Math.PI / 2;
      const path = Skia.Path.Make();
      path.moveTo(CENTER, CENTER);
      path.arcToOval(
        Skia.XYWHRect(CENTER - RADIUS, CENTER - RADIUS, RADIUS * 2, RADIUS * 2),
        startAngle * (180 / Math.PI),
        segmentAngle * (180 / Math.PI),
        false
      );
      path.close();
      return path;
    }),
  []);

  const handleSpinComplete = useCallback((finalRotation) => {
    const normalizedAngle = ((finalRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const selectedIndex =
      Math.floor(((Math.PI * 2 - normalizedAngle) / (Math.PI * 2)) * SKILL_SEGMENTS.length)
      % SKILL_SEGMENTS.length;
    onSkillSelected(SKILL_SEGMENTS[selectedIndex].id);
  }, [onSkillSelected]);

  const panGesture = useMemo(() =>
    Gesture.Pan()
      .onUpdate((event) => {
        'worklet';
        if (isSpinning.value) return;
        rotation.value += event.changeY * 0.01;
      })
      .onEnd((event) => {
        'worklet';
        if (isSpinning.value) return;

        if (Math.abs(event.velocityY) < 100) {
          // 너무 느리면 강제 스핀
          rotation.value += Math.PI * 4 * Math.sign(event.velocityY || 1);
          return;
        }

        isSpinning.value = true;
        rotation.value = withDecay(
          { velocity: event.velocityY * 0.005, deceleration: 0.997 },
          (finished) => {
            'worklet';
            if (finished) {
              isSpinning.value = false;
              runOnJS(handleSpinComplete)(rotation.value);
            }
          }
        );
      }),
  [rotation, isSpinning, handleSpinComplete]);

  return (
    <GestureDetector gesture={panGesture}>
      <Canvas style={{ width: WHEEL_SIZE, height: WHEEL_SIZE }}>
        <Group
          transform={[{ rotate: rotation }]}
          origin={{ x: CENTER, y: CENTER }}
        >
          {segmentPaths.map((path, index) => (
            <Path
              key={index}
              path={path}
              color={SKILL_SEGMENTS[index].color}
              style="fill"
            />
          ))}
        </Group>

        {/* 중앙 원 */}
        <Circle cx={CENTER} cy={CENTER} r={20} color="#1a1a2e" />

        {/* 포인터 (12시 방향 고정) */}
        <Path
          path={(() => {
            const p = Skia.Path.Make();
            p.moveTo(CENTER, 0);
            p.lineTo(CENTER - 10, 25);
            p.lineTo(CENTER + 10, 25);
            p.close();
            return p;
          })()}
          color="white"
        />
      </Canvas>
    </GestureDetector>
  );
};
```

## 제스처 조합 (동시 인식)

```jsx
import { Gesture } from 'react-native-gesture-handler';

// 탭 + 롱프레스 동시 인식
const combinedGesture = Gesture.Simultaneous(tapGesture, longPressGesture);

// 스크롤 중 탭 배제 (상호 배타)
const exclusiveGesture = Gesture.Exclusive(scrollGesture, tapGesture);
```

## Long Press — 타워 업그레이드 UI

```jsx
const longPressGesture = useMemo(() =>
  Gesture.LongPress()
    .minDuration(500)
    .onStart((event) => {
      'worklet';
      runOnJS(onShowTowerMenu)({ x: event.x, y: event.y });
    }),
[onShowTowerMenu]);
```
