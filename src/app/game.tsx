import React, { useCallback, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useGameStore } from '../game/store/gameStore';
import { useEnemySystem } from '../game/hooks/useEnemySystem';
import { useAttackSystem } from '../game/hooks/useAttackSystem';
import { useGameLoop } from '../game/hooks/useGameLoop';
import { GameCanvas } from '../game/components/GameCanvas';
import { HUD } from '../game/components/HUD';
import { RouletteModal } from '../game/components/RouletteModal';
import { UpgradeModal } from '../game/components/UpgradeModal';

export default function GameScreen() {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const characterX = screenWidth / 2;
  const characterY = screenHeight * 0.82;

  const wave = useGameStore((s) => s.wave);
  const gold = useGameStore((s) => s.gold);
  const castleHp = useGameStore((s) => s.castleHp);
  const maxCastleHp = useGameStore((s) => s.maxCastleHp);
  const score = useGameStore((s) => s.score);
  const gamePhase = useGameStore((s) => s.gamePhase);
  const rouletteCost = useGameStore((s) => s.rouletteCost);
  const acquiredSkills = useGameStore((s) => s.acquiredSkills);
  const pendingUpgrades = useGameStore((s) => s.pendingUpgrades);
  const character = useGameStore((s) => s.character);
  const totalEnemiesInWave = useGameStore((s) => s.totalEnemiesInWave);
  const enemiesKilledInWave = useGameStore((s) => s.enemiesKilledInWave);

  const killEnemy = useGameStore((s) => s.killEnemy);
  const enemyEscaped = useGameStore((s) => s.enemyEscaped);
  const spinRoulette = useGameStore((s) => s.spinRoulette);
  const selectUpgrade = useGameStore((s) => s.selectUpgrade);
  const startWave = useGameStore((s) => s.startWave);
  const openRoulette = useGameStore((s) => s.openRoulette);
  const closeRoulette = useGameStore((s) => s.closeRoulette);
  const skipToNextWave = useGameStore((s) => s.skipToNextWave);
  const proceedToUpgrade = useGameStore((s) => s.proceedToUpgrade);
  const resetGame = useGameStore((s) => s.resetGame);

  const isWaveActive = useRef(false);

  const { pool: enemies, prepareWave, updateSpawnTimer, resetPool } = useEnemySystem(screenWidth);
  const { projectilePool, skillEffectPool, attackElapsed, skillElapsed } = useAttackSystem();

  const launchWave = useCallback(
    (waveNum: number) => {
      if (isWaveActive.current) return;
      isWaveActive.current = true;
      const totalEnemies = prepareWave(waveNum);
      startWave(totalEnemies);
    },
    [prepareWave, startWave],
  );

  // 게임 시작 시 첫 웨이브
  useEffect(() => {
    launchWave(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // playing 상태 복귀 시 다음 웨이브 시작
  const prevPhaseRef = useRef(gamePhase);
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = gamePhase;

    if (prev !== 'playing' && gamePhase === 'playing' && !isWaveActive.current) {
      launchWave(wave);
    }
  }, [gamePhase, wave, launchWave]);

  // 웨이브 완료 감지 (모든 적 처치)
  useEffect(() => {
    if (
      isWaveActive.current &&
      totalEnemiesInWave > 0 &&
      enemiesKilledInWave >= totalEnemiesInWave
    ) {
      const alive = enemies.filter((e) => e.isAlive.value).length;
      if (alive === 0) {
        isWaveActive.current = false;
      }
    }
  }, [enemiesKilledInWave, totalEnemiesInWave, enemies]);

  const onEnemyKilled = useCallback(
    (level: number) => {
      killEnemy(level);
    },
    [killEnemy],
  );

  const onCastleDamaged = useCallback(() => {
    enemyEscaped();
  }, [enemyEscaped]);

  useGameLoop({
    enemies,
    projectiles: projectilePool,
    skillEffects: skillEffectPool,
    attackElapsed,
    skillElapsed,
    screenHeight,
    characterX,
    characterY,
    attackDamage: character.attackDamage,
    attackCooldown: character.attackCooldown,
    acquiredSkills,
    onEnemyKilled,
    onCastleDamaged,
    onSpawnTick: updateSpawnTimer,
    isPlaying: gamePhase === 'playing',
  });

  const handleRoulettePress = useCallback(() => {
    if (gold >= rouletteCost) openRoulette();
  }, [gold, rouletteCost, openRoulette]);

  const handleSkipWave = useCallback(() => {
    skipToNextWave();
  }, [skipToNextWave]);

  const handleRestart = useCallback(() => {
    resetPool();
    resetGame();
    isWaveActive.current = false;
    launchWave(1);
  }, [resetPool, resetGame, launchWave]);

  if (gamePhase === 'game_over') {
    return (
      <View style={[styles.gameOver, { width: screenWidth, height: screenHeight }]}>
        <Text style={styles.gameOverTitle}>💀 게임 오버</Text>
        <Text style={styles.gameOverScore}>점수: {score}</Text>
        <Text style={styles.gameOverWave}>웨이브 {wave} 도달</Text>
        <TouchableOpacity style={styles.restartButton} onPress={handleRestart}>
          <Text style={styles.restartText}>다시 시작</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.homeButton} onPress={() => router.back()}>
          <Text style={styles.homeText}>홈으로</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#1a1a2e' }}>
      <GameCanvas
        enemies={enemies}
        projectiles={projectilePool}
        skillEffects={skillEffectPool}
        screenWidth={screenWidth}
        screenHeight={screenHeight}
        characterX={characterX}
        characterY={characterY}
        castleHp={castleHp}
        maxCastleHp={maxCastleHp}
      />

      <HUD
        gold={gold}
        wave={wave}
        castleHp={castleHp}
        maxCastleHp={maxCastleHp}
        score={score}
        rouletteCost={rouletteCost}
        acquiredSkills={acquiredSkills}
        onRoulettePress={handleRoulettePress}
        onSkipWave={handleSkipWave}
        canAffordRoulette={gold >= rouletteCost}
        gamePhase={gamePhase}
      />

      {gamePhase === 'roulette' && (
        <RouletteModal
          gold={gold}
          rouletteCost={rouletteCost}
          onSpin={spinRoulette}
          onProceed={proceedToUpgrade}
          onClose={closeRoulette}
        />
      )}

      {gamePhase === 'upgrade' && pendingUpgrades.length > 0 && (
        <UpgradeModal upgrades={pendingUpgrades} onSelect={selectUpgrade} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gameOver: {
    backgroundColor: '#0d0d0d',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  gameOverTitle: {
    color: '#e74c3c',
    fontSize: 42,
    fontWeight: '900',
  },
  gameOverScore: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: '700',
  },
  gameOverWave: {
    color: '#aaa',
    fontSize: 16,
  },
  restartButton: {
    marginTop: 16,
    backgroundColor: '#3498db',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 28,
  },
  restartText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  homeButton: {
    backgroundColor: '#2c3e50',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 24,
  },
  homeText: {
    color: '#aaa',
    fontSize: 14,
  },
});
