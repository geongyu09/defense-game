# 성능 최적화 & 알려진 이슈

## 핵심 원칙

```
1. 매 프레임 변경되는 값   → useSharedValue (UI 스레드, bridge 없음)
2. 게임 메타 상태          → Zustand (JS 스레드, React re-render 허용)
3. Skia 동적 props         → SharedValue를 직접 전달 (re-render 없음)
4. Zustand 업데이트        → runOnJS로 UI 스레드에서 호출
5. 제스처 객체             → useMemo로 메모이제이션
6. 프레임 콜백             → useCallback으로 메모이제이션
```

## 성능 기준 (Reanimated 공식 문서)

```
iOS:     최대 500개 컴포넌트 동시 애니메이션
Android: 최대 100개 컴포넌트 동시 애니메이션 (저사양 기기 기준)
```

적이 많아지면 Skia의 `Group` + 배치 렌더링을 사용한다.

## useFrameCallback 메모이제이션

```jsx
// ✅ useCallback 필수 — 공식 권장사항
const frameCallback = useCallback((frameInfo) => {
  'worklet';
  // 게임 로직
}, [/* 의존성 배열 */]);

useFrameCallback(frameCallback);
```

## 제스처 메모이제이션

```jsx
// ✅ useMemo 필수 — 매 렌더마다 새 객체 생성 방지
const tapGesture = useMemo(() =>
  Gesture.Tap().onEnd(handleTap),
[handleTap]);
```

## Zustand 선택적 구독

```jsx
// ❌ 전체 구독 — 무관한 상태 변경에도 리렌더 발생
const store = useGameStore();

// ✅ 개별 구독 — 필요한 값만
const wave = useGameStore((s) => s.wave);
const gold = useGameStore((s) => s.gold);
```

## SharedValue 읽기 주의사항

```js
// ❌ JS 스레드에서 SharedValue 읽기 (비권장)
useEffect(() => {
  console.log(enemyX.value); // JS 스레드 블로킹 가능
}, []);

// ✅ worklet 내부에서만 읽기
const tick = () => {
  'worklet';
  const x = enemyX.value; // 안전
};

// ✅ JS 스레드에서 값이 필요하면 useAnimatedReaction 사용
useAnimatedReaction(
  () => gamePhase.value,
  (phase) => runOnJS(onPhaseChange)(phase)
);
```

## Canvas 분리로 불필요한 재렌더 방지

```jsx
<View style={{ flex: 1 }}>
  {/* 정적 배경 — 레벨 시작 시 한 번만 그림 */}
  <BackgroundCanvas style={StyleSheet.absoluteFill} />

  {/* 동적 오브젝트 — 매 프레임 업데이트 */}
  <GameCanvas style={StyleSheet.absoluteFill} />

  {/* React 컴포넌트 HUD — Zustand 구독, 이벤트 기반 업데이트 */}
  <HUD style={StyleSheet.absoluteFill} />
</View>
```

## 투사체 풀링 (Object Pooling)

고정 크기 풀을 미리 생성하고 재사용한다. 상세 구현은 `architecture.md`의 `useProjectilePool` 참고.

```js
// 풀에서 비활성 슬롯 재사용
const fireProjectile = ({ fromX, fromY, vx, vy, damage }) => {
  const proj = pool.current.find((p) => !p.isActive.value);
  if (!proj) return; // 풀 소진 시 스킵 (새 할당 없음)

  proj.x.value = fromX;
  // ...
  proj.isActive.value = true;
};
```

---

## 알려진 이슈 & 해결책

### 1. iOS - useFrameCallback + Gesture 속도 이슈

제스처 중 `useFrameCallback`이 예상보다 빠르게 호출되는 버그가 iOS에서 보고됨.

```js
// 해결: delta time 캡 설정
const tick = (frameInfo) => {
  'worklet';
  const delta = frameInfo.timeSincePreviousFrame ?? 16;
  const normalizedDelta = Math.min(delta, 50); // 최대 50ms (20fps 하한선)

  enemy.x.value += enemy.speed.value * (normalizedDelta / 1000);
};
```

### 2. Reanimated 4 마이그레이션 변경사항

```js
// Reanimated 3.x (구버전) — 더 이상 작동 안 함
import { runOnUI, scheduleOnRuntime } from 'react-native-reanimated';

// Reanimated 4.x (현재)
import { scheduleOnUI } from 'react-native-worklets';
```

### 3. Android NDK 빌드 오류

```bash
# 원인: NDK 미설치
# 해결: Android Studio → SDK Manager → SDK Tools → NDK 설치
```

### 4. Android 릴리즈 빌드 - Skia 클래스 난독화

```
# proguard-rules.pro
-keep class com.shopify.reactnative.skia.** { *; }
```

### 5. babel.config.js - Reanimated 플러그인 순서

```js
// ❌ 잘못된 위치
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    'react-native-reanimated/plugin', // 다른 플러그인 앞에 오면 안 됨
    'some-other-plugin',
  ],
};

// ✅ 올바른 위치: 항상 마지막
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    'some-other-plugin',
    'react-native-reanimated/plugin', // 반드시 마지막
  ],
};
```

### 6. Skia Image null 체크

```jsx
const image = useImage(require('./assets/tower.png'));
if (!image) return null; // 로딩 완료 전 null 반환 필수 — 없으면 크래시
```

### 7. SharedValue 배열 업데이트 패턴

```js
// ❌ 직접 인덱스 수정 — Reanimated가 변경을 감지 못함
lastFireTimes.value[i] = now;

// ✅ 새 배열로 교체
lastFireTimes.value = lastFireTimes.value.map((t, idx) =>
  idx === i ? now : t
);
```
