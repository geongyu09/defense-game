import React from 'react';
import {
  Canvas,
  Circle,
  Rect,
  RoundedRect,
  Group,
} from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';
import { EnemyEntity, ProjectileEntity, SkillEffectEntity } from '../types';

interface Props {
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  skillEffects: SkillEffectEntity[];
  screenWidth: number;
  screenHeight: number;
  characterX: number;
  characterY: number;
  castleHp: number;
  maxCastleHp: number;
}

const EnemySprite = ({ enemy }: { enemy: EnemyEntity }) => {
  const visibility = useDerivedValue(() => (enemy.isAlive.value ? 1 : 0));
  const hpBarWidth = useDerivedValue(() =>
    Math.max(0, (enemy.hp.value / enemy.maxHp.value) * (enemy.radius.value * 2)),
  );
  const hpColor = useDerivedValue(() => {
    const ratio = enemy.hp.value / enemy.maxHp.value;
    if (ratio > 0.6) return '#4caf50';
    if (ratio > 0.3) return '#ff9800';
    return '#f44336';
  });
  const hpBarBgX = useDerivedValue(() => enemy.x.value - enemy.radius.value);
  const hpBarY = useDerivedValue(() => enemy.y.value - enemy.radius.value - 10);
  const hpBarBgW = useDerivedValue(() => enemy.radius.value * 2);

  return (
    <Group opacity={visibility}>
      <Circle cx={enemy.x} cy={enemy.y} r={enemy.radius} color="#c0392b" />
      {/* HP바 배경 */}
      <Rect x={hpBarBgX} y={hpBarY} width={hpBarBgW} height={5} color="#333333" />
      {/* HP바 */}
      <Rect x={hpBarBgX} y={hpBarY} width={hpBarWidth} height={5} color={hpColor} />
    </Group>
  );
};

const ProjectileSprite = ({ proj }: { proj: ProjectileEntity }) => {
  const visibility = useDerivedValue(() => (proj.isActive.value ? 1 : 0));
  return <Circle cx={proj.x} cy={proj.y} r={proj.radius} color="#f1c40f" opacity={visibility} />;
};

const SkillEffectSprite = ({ effect }: { effect: SkillEffectEntity }) => (
  <Circle
    cx={effect.x}
    cy={effect.y}
    r={effect.radius}
    color={effect.color}
    opacity={effect.alpha}
    style="stroke"
    strokeWidth={4}
  />
);

export const GameCanvas = ({
  enemies,
  projectiles,
  skillEffects,
  screenWidth,
  screenHeight,
  characterX,
  characterY,
  castleHp,
  maxCastleHp,
}: Props) => {
  const castleBarWidth = Math.max(0, (screenWidth * 0.6 * castleHp) / maxCastleHp);
  const castleLeft = screenWidth * 0.2;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {/* 배경 */}
      <Rect x={0} y={0} width={screenWidth} height={screenHeight} color="#1a1a2e" />

      {/* 지면 라인 */}
      <Rect x={0} y={characterY - 55} width={screenWidth} height={3} color="#0f3460" />

      {/* 성 */}
      <RoundedRect
        x={screenWidth / 2 - 55}
        y={characterY - 25}
        width={110}
        height={70}
        r={8}
        color="#2c3e50"
      />
      <Rect x={screenWidth / 2 - 55} y={characterY - 50} width={22} height={30} color="#2c3e50" />
      <Rect x={screenWidth / 2 + 33} y={characterY - 50} width={22} height={30} color="#2c3e50" />
      <RoundedRect
        x={screenWidth / 2 - 16}
        y={characterY + 5}
        width={32}
        height={38}
        r={16}
        color="#1a1a2e"
      />

      {/* 캐릭터 */}
      <Circle cx={characterX} cy={characterY} r={18} color="#3498db" />
      <Rect x={characterX - 2} y={characterY - 32} width={4} height={24} color="#ecf0f1" />
      <Rect x={characterX - 8} y={characterY - 26} width={16} height={3} color="#ecf0f1" />

      {/* 스킬 이펙트 */}
      {skillEffects.map((effect, i) => (
        <SkillEffectSprite key={i} effect={effect} />
      ))}

      {/* 투사체 */}
      {projectiles.map((proj, i) => (
        <ProjectileSprite key={i} proj={proj} />
      ))}

      {/* 적 */}
      {enemies.map((enemy, i) => (
        <EnemySprite key={i} enemy={enemy} />
      ))}
    </Canvas>
  );
};
