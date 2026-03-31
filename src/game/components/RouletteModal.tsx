import React, { useCallback, useMemo, useRef, useState } from 'react';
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
  withDecay,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { ALL_ICON_TYPES, IconType, ICON_COLORS, ICON_LABELS } from '../constants/upgrades';
import { RouletteResult } from '../store/gameStore';

const SLOT_WIDTH = 70;
const SLOT_COUNT = 6;
const VISIBLE_SLOTS = 5;
const STRIP_WIDTH = SLOT_WIDTH * SLOT_COUNT;

interface Props {
  gold: number;
  rouletteCost: number;
  onSpin: () => RouletteResult | null;
  onProceed: () => void; // 결과 확인 후 업그레이드 선택으로 이동
  onClose: () => void;   // 스핀 없이 닫기
}

export const RouletteModal = ({ gold, rouletteCost, onSpin, onProceed, onClose }: Props) => {
  const canAfford = gold >= rouletteCost;
  const [result, setResult] = useState<RouletteResult | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const translateX = useSharedValue(0);

  // 랜덤 슬롯 스트립 (룰렛 결과가 반영된 긴 배열)
  const [slotStrip, setSlotStrip] = useState<IconType[]>(() =>
    Array.from({ length: 30 }, () => ALL_ICON_TYPES[Math.floor(Math.random() * ALL_ICON_TYPES.length)]),
  );

  const handleSpin = useCallback(() => {
    if (!canAfford || isSpinning) return;
    setIsSpinning(true);

    const spinResult = onSpin();
    if (!spinResult) {
      setIsSpinning(false);
      return;
    }

    // 슬롯 스트립 업데이트: 마지막 6칸에 결과 반영
    const newStrip = Array.from({ length: 24 }, () =>
      ALL_ICON_TYPES[Math.floor(Math.random() * ALL_ICON_TYPES.length)],
    );
    const resultStrip = [...newStrip, ...spinResult.slots];
    setSlotStrip(resultStrip);

    // 목표 위치: 마지막 6칸 중앙에 정렬
    const targetOffset = -(resultStrip.length - VISIBLE_SLOTS) * SLOT_WIDTH;
    const startV = -800 - Math.random() * 400;

    translateX.value = 0;
    translateX.value = withDecay(
      {
        velocity: startV,
        deceleration: 0.997,
        clamp: [targetOffset - 20, 0],
      },
      (finished) => {
        'worklet';
        if (finished) {
          runOnJS(setResult)(spinResult);
          runOnJS(setIsSpinning)(false);
        }
      },
    );
  }, [canAfford, isSpinning, onSpin, translateX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Text style={styles.title}>🎰 룰렛</Text>
        <Text style={styles.cost}>비용: {rouletteCost}G (보유: {gold}G)</Text>

        {/* 슬롯 뷰 */}
        <View style={styles.slotWindow}>
          {/* 중앙 포인터 */}
          <View style={styles.pointer} />
          <Animated.View style={[styles.slotStrip, animStyle]}>
            {slotStrip.map((icon, i) => (
              <View
                key={i}
                style={[styles.slot, { backgroundColor: ICON_COLORS[icon] + '33' }]}
              >
                <Text style={styles.slotIcon}>{ICON_LABELS[icon]}</Text>
              </View>
            ))}
          </Animated.View>
        </View>

        {/* 결과 표시 */}
        {result && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>결과!</Text>
            <View style={styles.resultSlots}>
              {result.slots.map((icon, i) => (
                <View
                  key={i}
                  style={[
                    styles.resultSlot,
                    icon === result.dominantIcon && styles.resultSlotHighlight,
                    { borderColor: ICON_COLORS[icon] },
                  ]}
                >
                  <Text style={styles.resultIcon}>{ICON_LABELS[icon]}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.dominantText}>
              우세 아이콘: {ICON_LABELS[result.dominantIcon]} ({result.dominantIcon})
            </Text>
          </View>
        )}

        <View style={styles.buttons}>
          {!result ? (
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
  slotWindow: {
    width: SLOT_WIDTH * VISIBLE_SLOTS,
    height: SLOT_WIDTH,
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#444',
    position: 'relative',
  },
  pointer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: SLOT_WIDTH * 2,
    width: SLOT_WIDTH,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#FFD700',
    zIndex: 10,
  },
  slotStrip: {
    flexDirection: 'row',
    height: SLOT_WIDTH,
  },
  slot: {
    width: SLOT_WIDTH,
    height: SLOT_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderColor: '#333',
  },
  slotIcon: {
    fontSize: 32,
  },
  resultContainer: {
    alignItems: 'center',
    gap: 8,
  },
  resultTitle: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '700',
  },
  resultSlots: {
    flexDirection: 'row',
    gap: 6,
  },
  resultSlot: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  resultSlotHighlight: {
    backgroundColor: 'rgba(255,215,0,0.2)',
  },
  resultIcon: {
    fontSize: 22,
  },
  dominantText: {
    color: '#ccc',
    fontSize: 12,
    textAlign: 'center',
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
