import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Upgrade, ICON_COLORS, ICON_LABELS } from '../constants/upgrades';

interface Props {
  upgrades: Upgrade[];
  onSelect: (upgrade: Upgrade) => void;
}

export const UpgradeModal = ({ upgrades, onSelect }: Props) => {
  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Text style={styles.title}>✨ 업그레이드 선택</Text>
        <Text style={styles.subtitle}>하나를 선택하세요</Text>

        <View style={styles.options}>
          {upgrades.map((upgrade) => (
            <TouchableOpacity
              key={upgrade.id}
              style={[
                styles.optionCard,
                { borderColor: ICON_COLORS[upgrade.iconType] },
              ]}
              onPress={() => onSelect(upgrade)}
              activeOpacity={0.7}
            >
              <View style={styles.optionHeader}>
                <Text style={styles.optionIcon}>{ICON_LABELS[upgrade.iconType]}</Text>
                <Text style={styles.optionName}>{upgrade.name}</Text>
              </View>
              <Text style={styles.optionDesc}>{upgrade.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {upgrades.length === 0 && (
          <Text style={styles.noUpgrade}>사용 가능한 업그레이드가 없습니다</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modal: {
    backgroundColor: '#1e1e2e',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: '#aaa',
    fontSize: 13,
  },
  options: {
    width: '100%',
    gap: 10,
  },
  optionCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: 2,
    padding: 16,
    gap: 6,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionIcon: {
    fontSize: 22,
  },
  optionName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  optionDesc: {
    color: '#bbb',
    fontSize: 13,
    lineHeight: 18,
  },
  noUpgrade: {
    color: '#888',
    fontSize: 14,
  },
});
