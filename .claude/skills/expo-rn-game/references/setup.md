# 프로젝트 초기 세팅

## Expo + Skia 템플릿으로 시작 (권장)

```bash
# Skia가 미리 설정된 Expo 템플릿으로 새 프로젝트 생성
npx create-expo-app my-game -e with-skia
cd my-game
```

## 추가 패키지 설치

```bash
# 핵심 게임 라이브러리
npx expo install @shopify/react-native-skia
npx expo install react-native-reanimated
npx expo install react-native-gesture-handler

# 상태 관리
npm install zustand

# 물리 엔진 (충돌 감지가 복잡할 때만 추가)
npm install matter-js
npm install --save-dev @types/matter-js

# 사운드 (선택사항)
npx expo install expo-av
```

## 버전 호환성 (2025 기준)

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

> React Native < 0.79를 사용 중이라면 `@shopify/react-native-skia@1.12.4 이하`를 사용해야 한다.

## babel.config.js 설정

```js
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    'react-native-reanimated/plugin', // 반드시 마지막에 위치해야 한다
  ],
};
```

## GestureHandlerRootView 래핑

```jsx
// App.js 또는 _layout.tsx (Expo Router)
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* 앱 전체 컨텐츠 */}
    </GestureHandlerRootView>
  );
}
```

## 120fps 활성화 (iOS)

```xml
<!-- ios/[앱이름]/Info.plist -->
<key>CADisableMinimumFrameDurationOnPhone</key>
<true/>
```

## Android NDK 설정

```bash
# Android Studio → SDK Manager → SDK Tools → NDK 설치
# 환경변수 설정
export ANDROID_NDK=/Users/username/Library/Android/sdk/ndk/<version>
```

## Android 릴리즈 빌드 Proguard 설정

```
# proguard-rules.pro
-keep class com.shopify.reactnative.skia.** { *; }
```

## 웹 지원 시 (CanvasKit WASM)

```js
// index.web.js
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

LoadSkiaWeb().then(async () => {
  const App = (await import('./src/App')).default;
  AppRegistry.registerComponent('App', () => App);
});
```
