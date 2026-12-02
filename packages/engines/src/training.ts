import type { SetEntry } from '@supotsu/core';

/**
 * Training Engine (Master Prompt P36 — progression). Double-progression
 * suggestion: keep adding reps within a range at a fixed load, then bump the
 * load and reset to the bottom of the range. Pure — the last session's sets for
 * one exercise in, the next target out. Nothing hidden: every suggestion states
 * its reason.
 */

export interface ProgressionOptions {
  /** Working rep range [low, high]. */
  repRange?: [number, number];
  /** Load increment (kg) when the top of the range is reached. */
  incrementKg?: number;
}

/**
 * Pourquoi cette suggestion — donnée structurée, pas une phrase. Le moteur
 * reste sans langue : c'est l'app qui traduit chaque `kind` avec ses
 * paramètres (clés sport.progression.rationale.*).
 */
export type ProgressionRationale =
  | { kind: 'addRep'; reps: number }
  | { kind: 'increaseLoad'; fromWeightKg: number; toWeightKg: number; highReps: number; lowReps: number }
  | { kind: 'addRepSameLoad'; reps: number; weightKg: number };

export interface ProgressionSuggestion {
  weightKg?: number;
  reps?: number;
  rationale: ProgressionRationale;
}

/** The heaviest working set of a session (ties broken by most reps). */
function topSet(sets: SetEntry[]): SetEntry | undefined {
  return sets
    .filter((s) => s.weightKg !== undefined && s.reps !== undefined)
    .sort((a, b) => b.weightKg! - a.weightKg! || b.reps! - a.reps!)[0];
}

/**
 * Suggest the next target for an exercise from its most recent session's sets.
 * Weighted sets follow double progression; bodyweight/rep-only sets just add a
 * rep. Returns undefined when there is nothing to progress from.
 */
export function suggestProgression(
  session: SetEntry[],
  options: ProgressionOptions = {},
): ProgressionSuggestion | undefined {
  const [low, high] = options.repRange ?? [8, 12];
  const inc = options.incrementKg ?? 2.5;

  const top = topSet(session);
  if (!top) {
    // No load recorded → progress reps only.
    const bestReps = session
      .filter((s) => s.reps !== undefined)
      .reduce<number | undefined>((m, s) => (m === undefined ? s.reps : Math.max(m, s.reps!)), undefined);
    if (bestReps === undefined) return undefined;
    return { reps: bestReps + 1, rationale: { kind: 'addRep', reps: bestReps + 1 } };
  }

  if (top.reps! >= high) {
    const weightKg = Math.round((top.weightKg! + inc) * 2) / 2;
    return {
      weightKg,
      reps: low,
      rationale: {
        kind: 'increaseLoad',
        fromWeightKg: top.weightKg!,
        toWeightKg: weightKg,
        highReps: high,
        lowReps: low,
      },
    };
  }
  return {
    weightKg: top.weightKg,
    reps: top.reps! + 1,
    rationale: { kind: 'addRepSameLoad', reps: top.reps! + 1, weightKg: top.weightKg! },
  };
}

/**
 * Pourquoi monter, descendre ou rester sur la variante — donnée structurée,
 * traduite par l'app (clés sport.ladder.rationale.*), comme ProgressionRationale.
 */
export type VariantRationale =
  | { kind: 'mastered'; sessions: number; sets: number; target: number; unit: 'reps' | 'sec' }
  | { kind: 'struggling'; sessions: number; completionPct: number }
  | { kind: 'topOfLadder' }
  | { kind: 'bottomOfLadder' }
  | { kind: 'keepWorking' }
  | { kind: 'notEnoughData'; sessions: number; required: number };

export interface VariantProgressionInput {
  /**
   * Les séances récentes sur cette variante, la plus récente d'abord ; chacune
   * = ses séries de cet exercice. Seules les séries de travail cochées comptent.
   */
  sessions: SetEntry[][];
  /** Cran au-dessus / en dessous dans l'échelle (adjacentVariant), s'il existe. */
  harderExerciseId?: string;
  easierExerciseId?: string;
  /** Séances consécutives requises pour changer de cran. */
  requiredSessions?: number;
  /** Sous cette part du volume prévu réalisé, la séance compte comme un échec. */
  failRatio?: number;
}

export interface VariantProgressionSuggestion {
  action: 'level_up' | 'hold' | 'level_down';
  nextExerciseId?: string;
  rationale: VariantRationale;
}

interface SessionVerdict {
  mastered: boolean;
  failed: boolean;
  sets: number;
  target: number;
  unit: 'reps' | 'sec';
  completion: number;
}

/** Prévu vs fait d'une séance ; undefined si rien d'évaluable (aucune série cochée avec un objectif). */
function judgeSession(sets: SetEntry[], failRatio: number): SessionVerdict | undefined {
  const work = sets.filter((s) => !s.isWarmup && s.completedAt);
  const timed = work.length > 0 && work.every((s) => s.plannedReps == null && s.plannedDurationSec != null);
  const pairs = work
    .map((s) => (timed ? { target: s.plannedDurationSec, done: s.durationSec } : { target: s.plannedReps, done: s.reps }))
    .filter((p): p is { target: number; done: number | undefined } => p.target != null && p.target > 0);
  if (pairs.length === 0) return undefined;
  const totalTarget = pairs.reduce((a, p) => a + p.target, 0);
  const totalDone = pairs.reduce((a, p) => a + (p.done ?? 0), 0);
  const completion = totalDone / totalTarget;
  return {
    mastered: pairs.every((p) => (p.done ?? 0) >= p.target),
    failed: completion < failRatio,
    sets: pairs.length,
    target: Math.max(...pairs.map((p) => p.target)),
    unit: timed ? 'sec' : 'reps',
    completion,
  };
}

/**
 * Progression par variante (calisthénie) : toutes les séries au niveau du prévu
 * N séances de suite → cran au-dessus ; moins de `failRatio` du volume prévu N
 * séances de suite → cran en dessous ; sinon on reste. Pur et sans langue.
 */
export function suggestVariantProgression(input: VariantProgressionInput): VariantProgressionSuggestion {
  const required = input.requiredSessions ?? 2;
  const failRatio = input.failRatio ?? 0.6;
  const verdicts = input.sessions
    .map((s) => judgeSession(s, failRatio))
    .filter((v): v is SessionVerdict => v !== undefined)
    .slice(0, required);

  if (verdicts.length < required) {
    return { action: 'hold', rationale: { kind: 'notEnoughData', sessions: verdicts.length, required } };
  }

  if (verdicts.every((v) => v.mastered)) {
    if (!input.harderExerciseId) return { action: 'hold', rationale: { kind: 'topOfLadder' } };
    const last = verdicts[0]!;
    return {
      action: 'level_up',
      nextExerciseId: input.harderExerciseId,
      rationale: { kind: 'mastered', sessions: required, sets: last.sets, target: last.target, unit: last.unit },
    };
  }

  if (verdicts.every((v) => v.failed)) {
    if (!input.easierExerciseId) return { action: 'hold', rationale: { kind: 'bottomOfLadder' } };
    const avg = verdicts.reduce((a, v) => a + v.completion, 0) / verdicts.length;
    return {
      action: 'level_down',
      nextExerciseId: input.easierExerciseId,
      rationale: { kind: 'struggling', sessions: required, completionPct: Math.round(avg * 100) },
    };
  }

  return { action: 'hold', rationale: { kind: 'keepWorking' } };
}
