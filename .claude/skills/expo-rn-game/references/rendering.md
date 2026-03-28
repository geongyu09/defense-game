# React Native Skia - 게임 렌더링

Skia는 GPU에서 직접 렌더링하기 때문에 React의 re-render 병목을 우회한다.

```
기존 RN: JS Thread → Bridge → UI Thread → 화면
Skia:    Skia Canvas → GPU → 화면 (JS re-render 없음)
```

## Canvas 기본 구조

```jsx
import { Canvas, Circle, Rect, Path, Text, useFont } from '@shopify/react-native-skia';

export const GameCanvas = () => {
  return (
    <Canvas style={{ flex: 1, backgroundColor: '#1a1a2e' }}>
      {/* 배경 */}
      <Rect x={0} y={0} width={400} height={800} color="#16213e" />
      {/* 적 */}
      <Circle cx={200} cy={100} r={20} color="red" />
      {/* 타워 */}
      <Rect x={180} y={380} width={40} height={40} color="#0f3460" />
    </Canvas>
  );
};
```

## 주요 드로잉 컴포넌트

```jsx
import {
  Canvas,      // 게임 캔버스 컨테이너
  Circle,      // 원형 적, 투사체
  Rect,        // 사각형 타워, 타일
  RoundedRect, // 둥근 사각형 UI
  Path,        // 커스텀 경로 (경로 표시, 복잡한 도형)
  Image,       // 스프라이트 이미지
  Text,        // HP, 점수 텍스트
  Group,       // 여러 요소 그룹핑 (transform 공유)
  Paint,       // 색상/스타일 정의
  Shadow,      // 그림자 효과
  BlurMask,    // 블러 이펙트 (파티클, 글로우)
} from '@shopify/react-native-skia';
```

## Skia + Reanimated 연동 (핵심 패턴)

SharedValue를 Skia props에 직접 전달하면 bridge 없이 UI 스레드에서 바로 렌더링된다.

```jsx
import { useSharedValue } from 'react-native-reanimated';
import { Canvas, Circle } from '@shopify/react-native-skia';

export const Enemy = ({ startX, startY }) => {
  const x = useSharedValue(startX);
  const y = useSharedValue(startY);

  return (
    <Canvas style={{ flex: 1 }}>
      {/* SharedValue를 props에 직접 전달 — re-render 없이 GPU에서 바로 업데이트 */}
      <Circle cx={x} cy={y} r={15} color="crimson" />
    </Canvas>
  );
};
```

## 이미지 스프라이트

```jsx
import { Canvas, Image, useImage } from '@shopify/react-native-skia';

export const TowerSprite = ({ x, y }) => {
  const image = useImage(require('./assets/tower.png'));
  if (!image) return null; // 이미지 로딩 중 null 반환 필수

  return (
    <Canvas style={{ flex: 1 }}>
      <Image
        image={image}
        x={x}
        y={y}
        width={40}
        height={40}
        fit="contain"
      />
    </Canvas>
  );
};
```

## Group으로 회전/변환 적용

```jsx
import { Canvas, Group, Rect } from '@shopify/react-native-skia';
import { useSharedValue } from 'react-native-reanimated';

export const RotatingTower = ({ x, y }) => {
  const rotation = useSharedValue(0);

  return (
    <Canvas style={{ flex: 1 }}>
      {/* origin을 타워 중심으로 설정해야 제자리 회전 */}
      <Group
        transform={[{ rotate: rotation }]}
        origin={{ x: x + 20, y: y + 20 }}
      >
        <Rect x={x} y={y} width={40} height={40} color="#0f3460" />
      </Group>
    </Canvas>
  );
};
```

## 파티클 이펙트 (적 사망)

```jsx
import { Canvas, Circle, Paint } from '@shopify/react-native-skia';
import { useSharedValue, withTiming } from 'react-native-reanimated';

export const DeathParticle = ({ x, y, color }) => {
  const opacity = useSharedValue(1);
  const radius = useSharedValue(5);

  opacity.value = withTiming(0, { duration: 500 });
  radius.value = withTiming(20, { duration: 500 });

  return (
    <Circle cx={x} cy={y} r={radius} opacity={opacity}>
      <Paint color={color} />
    </Circle>
  );
};
```

## HP 바 (게임 UI 예시)

```jsx
import { Canvas, Rect, Text, useFont } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

export const HealthBar = ({ hp, maxHp, x, y }) => {
  const barWidth = useDerivedValue(() => (hp.value / maxHp) * 40);

  return (
    <Canvas style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {/* 배경 */}
      <Rect x={x - 20} y={y - 25} width={40} height={5} color="#333" />
      {/* HP */}
      <Rect x={x - 20} y={y - 25} width={barWidth} height={5} color="#00ff00" />
    </Canvas>
  );
};
```

## 성능: 정적/동적 Canvas 분리

정적 배경을 동적 게임 요소와 같은 Canvas에 두면 매 프레임 불필요하게 재렌더링된다.

```jsx
<View style={{ flex: 1 }}>
  {/* 정적 배경 — 거의 업데이트 안 됨 */}
  <BackgroundCanvas style={StyleSheet.absoluteFill} />

  {/* 동적 게임 요소 — 매 프레임 업데이트 */}
  <GameCanvas style={StyleSheet.absoluteFill} />

  {/* HUD UI — React 컴포넌트 (골드, 웨이브, 생명) */}
  <HUD style={StyleSheet.absoluteFill} />
</View>
```

## Skia Path로 커스텀 도형

```jsx
import { Canvas, Path, Skia } from '@shopify/react-native-skia';

// 삼각형 포인터 (룰렛 화살표 등)
const pointer = Skia.Path.Make();
pointer.moveTo(150, 0);
pointer.lineTo(140, 25);
pointer.lineTo(160, 25);
pointer.close();

// 원호 (파이 차트, 게이지 바)
const arc = Skia.Path.Make();
arc.arcToOval(
  Skia.XYWHRect(50, 50, 200, 200),
  -90,   // startAngle (degrees)
  270,   // sweepAngle (degrees)
  false
);

export const CustomShape = () => (
  <Canvas style={{ flex: 1 }}>
    <Path path={pointer} color="white" />
    <Path path={arc} color="#4CAF50" style="stroke" strokeWidth={4} />
  </Canvas>
);
```
