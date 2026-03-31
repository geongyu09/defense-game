import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ICON_LABELS } from '../constants/upgrades';
import { SkillInstance } from '../constants/skills';

interface Props {
  gold: number;
  wave: number;
  castleHp: number;
  maxCastleHp: number;
  score: number;
  rouletteCost: number;
  acquiredSkills: SkillInstance[];
  onRoulettePress: () => void;
  canAffordRoulette: boolean;
  gamePhase: string;
}

export const HUD = ({
  gold,
  wave,
  castleHp,
  maxCastleHp,
  score,
  rouletteCost,
  acquiredSkills,
  onRoulettePress,
  canAffordRoulette,
  gamePhase,
}: Props) => {
  return (
    <View style={styles.container} pointerEvents="box-none">
      {/* 상단 HUD */}
      <View style={styles.topBar}>
        <View style={styles.statBox}>
          <Text style={styles.label}>웨이브</Text>
          <Text style={styles.value}>{wave}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.label}>점수</Text>
          <Text style={styles.value}>{score}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.label}>💰 골드</Text>
          <Text style={[styles.value, styles.gold]}>{gold}</Text>
        </View>
      </View>

      {/* 성 HP 바 */}
      <View style={styles.castleHpContainer}>
        <Text style={styles.castleLabel}>🏰 {castleHp}/{maxCastleHp}</Text>
        <View style={styles.castleHpBar}>
          <View
            style={[
              styles.castleHpFill,
              { width: `${(castleHp / maxCastleHp) * 100}%` },
            ]}
          />
        </View>
      </View>

      {/* 스킬 목록 */}
      {acquiredSkills.length > 0 && (
        <View style={styles.skillsContainer}>
          {acquiredSkills.map((skill) => (
            <View key={skill.type} style={styles.skillChip}>
              <Text style={styles.skillIcon}>{ICON_LABELS[skill.type]}</Text>
              <Text style={styles.skillName}>{skill.name}</Text>
            </View>
          ))}
        </View>
      )}

      {/* 하단 룰렛 버튼 */}
      {(gamePhase === 'playing' || gamePhase === 'roulette') && (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.rouletteButton, !canAffordRoulette && styles.rouletteButtonDisabled]}
            onPress={onRoulettePress}
            disabled={!canAffordRoulette}
          >
            <Text style={styles.rouletteButtonText}>
              🎰 룰렛 ({rouletteCost}G)
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingTop: 52,
  },
  statBox: {
    alignItems: 'center',
  },
  label: {
    color: '#aaa',
    fontSize: 11,
  },
  value: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  gold: {
    color: '#FFD700',
  },
  castleHpContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  castleLabel: {
    color: '#fff',
    fontSize: 12,
    marginBottom: 2,
  },
  castleHpBar: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  castleHpFill: {
    height: '100%',
    backgroundColor: '#e74c3c',
    borderRadius: 4,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    gap: 6,
  },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  skillIcon: {
    fontSize: 14,
  },
  skillName: {
    color: '#fff',
    fontSize: 11,
  },
  bottomBar: {
    alignItems: 'center',
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  rouletteButton: {
    backgroundColor: '#8e44ad',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30,
    shadowColor: '#8e44ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  rouletteButtonDisabled: {
    backgroundColor: '#555',
    shadowOpacity: 0,
  },
  rouletteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
