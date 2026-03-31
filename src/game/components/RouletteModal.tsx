import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { ALL_ICON_TYPES, IconType, ICON_COLORS, ICON_LABELS } from '../constants/upgrades';
import { RouletteResult } from '../store/gameStore';

const SLOT_SIZE = 90;
const STRIP_RANDOM_COUNT = 20;
const TARGET_TRANSLATE_Y = -(STRIP_RANDOM_COUNT * SLOT_SIZE); // -1800

const SLOT_CONFIGS = [
  { delay: 0,    duration: 1800 },
  { delay: 200,  duration: 1900 },
  { delay: 400,  duration: 2000 },
  { delay: 600,  duration: 2100 },
  { delay: 800,  duration: 2200 },
  { delay: 1000, duration: 2300 },
] as const;

function buildStrip(resultIcon: IconType): IconType[] {
  const randoms = Array.from(
    { length: STRIP_RANDOM_COUNT },
    () => ALL_ICON_TYPES[Math.floor(Math.random() * ALL_ICON_TYPES.length)],
  );
  return [...randoms, resultIcon];
}

function buildInitialStrips(): IconType[][] {
  return Array.from({ length: 6 }, () =>
    Array.from(
      { length: STRIP_RANDOM_COUNT + 1 },
      () => ALL_ICON_TYPES[Math.floor(Math.random() * ALL_ICON_TYPES.length)],
    ),
  );
}

interface SlotColumnProps {
  strip: IconType[];
  delay: number;
  duration: number;
  isSpinning: boolean;
  isHighlighted: boolean;
  onStopComplete?: () => void;
}

const SlotColumn = ({ strip, delay, duration, isSpinning, isHighlighted, onStopComplete }: SlotColumnProps) => {
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (!isSpinning) return;
    translateY.value = 0;
    translateY.value = withDelay(
      delay,
      withTiming(
        TARGET_TRANSLATE_Y,
        {
          duration,
          easing: Easing.bezier(0.12, 0.8, 0.2, 1.0),
        },
        (finished) => {
          'worklet';
          if (finished && onStopComplete) {
            runOnJS(onStopComplete)();
          }
        },
      ),
    );
  }, [isSpinning]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const resultIcon = strip[STRIP_RANDOM_COUNT];

  return (
    <View
      style={[
        styles.slotWindow,
        isHighlighted && {
          borderColor: ICON_COLORS[resultIcon],
          borderWidth: 3,
          backgroundColor: ICON_COLORS[resultIcon] + '22',
        },
      ]}
    >
      <Animated.View style={[styles.slotStrip, animStyle]}>
        {strip.map((icon, i) => (
          <View
            key={i}
            style={[styles.slotCell, { backgroundColor: ICON_COLORS[icon] + '22' }]}
          >
            <Text style={styles.slotIcon}>{ICON_LABELS[icon]}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
};

interface Props {
  gold: number;
  rouletteCost: number;
  onSpin: () => RouletteResult | null;
  onProceed: () => void;
  onClose: () => void;
}

export const RouletteModal = ({ gold, rouletteCost, onSpin, onProceed, onClose }: Props) => {
  const canAfford = gold >= rouletteCost;
  const [strips, setStrips] = useState<IconType[][]>(buildInitialStrips);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const currentSpinResult = useRef<RouletteResult | null>(null);
  const didAutoSpin = useRef(false);

  const handleAllStopped = useCallback(() => {
    const r = currentSpinResult.current;
    if (r) setResult(r);
    setShowResult(true);
    setIsSpinning(false);
  }, []);

  const handleSpin = useCallback(() => {
    if (!canAfford || isSpinning) return;

    const spinResult = onSpin();
    if (!spinResult) return;

    currentSpinResult.current = spinResult;
    setShowResult(false);
    setResult(null);

    const newStrips = spinResult.slots.map((icon) => buildStrip(icon));
    setStrips(newStrips);
    setIsSpinning(true);
  }, [canAfford, isSpinning, onSpin]);

  useEffect(() => {
    if (didAutoSpin.current) return;
    didAutoSpin.current = true;
    handleSpin();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Text style={styles.title}>🎰 룰렛</Text>
        <Text style={styles.cost}>비용: {rouletteCost}G (보유: {gold}G)</Text>

        {/* 6개 슬롯 그리드 (3x2) */}
        <View style={styles.slotGrid}>
          {strips.map((strip, i) => (
            <SlotColumn
              key={i}
              strip={strip}
              delay={SLOT_CONFIGS[i].delay}
              duration={SLOT_CONFIGS[i].duration}
              isSpinning={isSpinning}
              isHighlighted={showResult && result != null && strip[STRIP_RANDOM_COUNT] === result.dominantIcon}
              onStopComplete={i === 5 ? handleAllStopped : undefined}
            />
          ))}
        </View>

        {/* 결과 텍스트 */}
        {showResult && result && (
          <View style={styles.resultInfo}>
            <Text style={styles.resultLabel}>우세 속성</Text>
            <Text style={[styles.resultIcon, { color: ICON_COLORS[result.dominantIcon] }]}>
              {ICON_LABELS[result.dominantIcon]}
            </Text>
            <Text style={styles.resultName}>{result.dominantIcon}</Text>
          </View>
        )}

        {/* 버튼 */}
        <View style={styles.buttons}>
          {!showResult ? (
            <>
              <TouchableOpacity
                style={[styles.spinButton, (!canAfford || isSpinning) && styles.buttonDisabled]}
                onPress={handleSpin}
                disabled={!canAfford || isSpinning}
              >
                <Text style={styles.spinButtonText}>
                  {isSpinning ? '돌리는 중...' : '돌리기!'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Text style={styles.closeButtonText}>닫기</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.spinButton} onPress={onProceed}>
              <Text style={styles.spinButtonText}>업그레이드 선택 →</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#1e1e2e',
    borderRadius: 20,
    padding: 24,
    width: Dimensions.get('window').width * 0.9,
    alignItems: 'center',
    gap: 16,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  cost: {
    color: '#FFD700',
    fontSize: 14,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    width: SLOT_SIZE * 3 + 8 * 2,
  },
  slotWindow: {
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#444',
  },
  slotStrip: {
    flexDirection: 'column',
  },
  slotCell: {
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotIcon: {
    fontSize: 36,
  },
  resultInfo: {
    alignItems: 'center',
    gap: 4,
  },
  resultLabel: {
    color: '#aaa',
    fontSize: 13,
  },
  resultIcon: {
    fontSize: 40,
  },
  resultName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  spinButton: {
    backgroundColor: '#8e44ad',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
  },
  buttonDisabled: {
    backgroundColor: '#555',
  },
  spinButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  closeButton: {
    backgroundColor: '#2c3e50',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
