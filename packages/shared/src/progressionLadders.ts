/**
 * Échelles de progression au poids du corps : pour chaque mouvement, ses
 * variantes rangées de la plus facile à la plus dure. En calisthénie on
 * progresse en changeant de variante, pas en ajoutant de la charge — c'est le
 * pendant de la double progression en charge (suggestProgression).
 *
 * Structure curée à la main, pas dérivée des noms : dans free-exercise-db,
 * `Split_Squats` est une fente sautée et `Chair_Squat` un squat à la barre.
 * Chaque id doit exister au catalogue de l'app (exercises.data.json ou un
 * supplément) et en base (public.exercises) — vérifié par un test côté app.
 *
 * Un exercice appartient à UNE seule échelle : sinon « le cran suivant » n'a
 * plus de sens, et le niveau retenu par échelle se contredirait.
 */

export type LadderPattern = 'push' | 'dip' | 'pike' | 'squat' | 'lunge' | 'hinge' | 'pull' | 'row' | 'core';

export interface ProgressionLadder {
  id: string;
  pattern: LadderPattern;
  /** Ids d'exercice, du plus facile (index 0) au plus dur. */
  steps: string[];
}

export const PROGRESSION_LADDERS: ProgressionLadder[] = [
  {
    id: 'push-up',
    pattern: 'push',
    steps: [
      'Incline_Push-Up',
      'Pushups',
      'Decline_Push-Up',
      'Push-Ups_-_Close_Triceps_Position',
      'Archer_Push-Up',
      'One-Arm_Push-Up',
    ],
  },
  { id: 'dip', pattern: 'dip', steps: ['Bench_Dips', 'Dips_-_Triceps_Version', 'Ring_Dips'] },
  { id: 'pike', pattern: 'pike', steps: ['Pike_Push-Up', 'Handstand_Push-Ups'] },
  { id: 'squat', pattern: 'squat', steps: ['Bodyweight_Squat', 'Bulgarian_Split_Squat', 'Pistol_Squat'] },
  { id: 'lunge', pattern: 'lunge', steps: ['Bodyweight_Walking_Lunge', 'Split_Jump'] },
  { id: 'hinge', pattern: 'hinge', steps: ['Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge', 'Natural_Glute_Ham_Raise'] },
  {
    id: 'pull-up',
    pattern: 'pull',
    steps: ['Negative_Pull-Up', 'Band_Assisted_Pull-Up', 'Pullups', 'Archer_Pull-Up', 'Weighted_Pull_Ups', 'Muscle_Up'],
  },
  { id: 'row', pattern: 'row', steps: ['Suspended_Row', 'Inverted_Row', 'Inverted_Row_with_Straps'] },
  {
    id: 'leg-raise',
    pattern: 'core',
    steps: ['Bent-Knee_Hip_Raise', 'Flat_Bench_Lying_Leg_Raise', 'Hanging_Knee_Raise', 'Hanging_Leg_Raise', 'Hanging_Pike'],
  },
];

const LADDER_BY_EXERCISE = new Map<string, ProgressionLadder>(
  PROGRESSION_LADDERS.flatMap((l) => l.steps.map((exerciseId) => [exerciseId, l] as const)),
);

export function ladderForExercise(exerciseId: string): ProgressionLadder | undefined {
  return LADDER_BY_EXERCISE.get(exerciseId);
}

/** La variante un cran plus dure (1) ou plus facile (-1) ; undefined au bout de l'échelle. */
export function adjacentVariant(exerciseId: string, dir: 1 | -1): string | undefined {
  const ladder = LADDER_BY_EXERCISE.get(exerciseId);
  if (!ladder) return undefined;
  return ladder.steps[ladder.steps.indexOf(exerciseId) + dir];
}

/** Position dans l'échelle, pour un « Niveau 3/6 » (index commence à 0). */
export function stepOf(exerciseId: string): { index: number; total: number } | undefined {
  const ladder = LADDER_BY_EXERCISE.get(exerciseId);
  if (!ladder) return undefined;
  return { index: ladder.steps.indexOf(exerciseId), total: ladder.steps.length };
}
