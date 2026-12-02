import type { SetEntry } from '@supotsu/core';
import { ladderForExercise } from '@supotsu/shared';

/**
 * Niveau retenu par échelle = la variante de la série cochée la plus récente
 * dans cette échelle. Déduit de l'historique plutôt que stocké à part : c'est
 * ce que l'utilisateur a réellement fait, et ça suit tous ses appareils.
 */
export function currentLadderLevels(recentCompleted: SetEntry[]): Record<string, string> {
  const levels: Record<string, string> = {};
  const latest: Record<string, string> = {};
  for (const s of recentCompleted) {
    const ladder = ladderForExercise(s.exerciseId);
    if (!ladder || !s.completedAt || s.isWarmup) continue;
    if (latest[ladder.id] === undefined || s.completedAt > latest[ladder.id]!) {
      latest[ladder.id] = s.completedAt;
      levels[ladder.id] = s.exerciseId;
    }
  }
  return levels;
}

/**
 * Remplace, sur les séries pas encore faites, l'exercice d'une échelle par la
 * variante voulue : choix explicite de la séance (`overrides`) d'abord, sinon
 * le niveau retenu. En mémoire seulement — c'est l'enregistrement de chaque
 * série qui écrit en base l'exercice réellement fait.
 *
 * Ignoré quand la séance contient plusieurs crans d'une même échelle : c'est
 * un choix du programme, pas un niveau à niveler.
 */
export function applyLadderVariants(
  sets: SetEntry[],
  levels: Record<string, string>,
  overrides: Record<string, string>,
): SetEntry[] {
  const pending = sets.filter((s) => !s.completedAt);
  const byLadder = new Map<string, Set<string>>();
  for (const s of pending) {
    const ladder = ladderForExercise(s.exerciseId);
    if (!ladder) continue;
    const ids = byLadder.get(ladder.id) ?? new Set<string>();
    ids.add(s.exerciseId);
    byLadder.set(ladder.id, ids);
  }

  const replace = new Map<string, string>();
  for (const [ladderId, ids] of byLadder) {
    if (ids.size !== 1) continue;
    const [current] = ids;
    const target = overrides[ladderId] ?? levels[ladderId];
    if (target && target !== current && ladderForExercise(target)?.id === ladderId) replace.set(current!, target);
  }
  if (replace.size === 0) return sets;

  return sets.map((s) => {
    const target = !s.completedAt ? replace.get(s.exerciseId) : undefined;
    return target ? { ...s, exerciseId: target } : s;
  });
}

/**
 * Les séances passées sur cet exercice, la plus récente d'abord, chacune avec
 * ses séries cochées — l'entrée de suggestVariantProgression. La séance en
 * cours est exclue : on juge ce qui est acquis, pas ce qui se fait.
 */
export function sessionsForExercise(recentCompleted: SetEntry[], exerciseId: string, excludeWorkoutId: string): SetEntry[][] {
  const byWorkout = new Map<string, SetEntry[]>();
  for (const s of recentCompleted) {
    if (s.exerciseId !== exerciseId || s.workoutId === excludeWorkoutId || !s.completedAt) continue;
    const list = byWorkout.get(s.workoutId) ?? [];
    list.push(s);
    byWorkout.set(s.workoutId, list);
  }
  const latest = (list: SetEntry[]): string => list.reduce((m, s) => (s.completedAt! > m ? s.completedAt! : m), '');
  return [...byWorkout.values()].sort((a, b) => latest(b).localeCompare(latest(a)));
}
