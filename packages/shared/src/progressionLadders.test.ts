import { describe, expect, it } from 'vitest';
import { PROGRESSION_LADDERS, adjacentVariant, ladderForExercise, stepOf } from './progressionLadders';

describe('PROGRESSION_LADDERS', () => {
  it('places each exercise in a single ladder', () => {
    const all = PROGRESSION_LADDERS.flatMap((l) => l.steps);
    expect(new Set(all).size).toBe(all.length);
  });

  it('has unique ladder ids and at least two steps per ladder', () => {
    expect(new Set(PROGRESSION_LADDERS.map((l) => l.id)).size).toBe(PROGRESSION_LADDERS.length);
    for (const l of PROGRESSION_LADDERS) expect(l.steps.length).toBeGreaterThanOrEqual(2);
  });
});

describe('adjacentVariant', () => {
  it('moves one step up or down', () => {
    expect(adjacentVariant('Pushups', 1)).toBe('Decline_Push-Up');
    expect(adjacentVariant('Pushups', -1)).toBe('Incline_Push-Up');
  });

  it('stops at both ends of the ladder', () => {
    expect(adjacentVariant('Incline_Push-Up', -1)).toBeUndefined();
    expect(adjacentVariant('One-Arm_Push-Up', 1)).toBeUndefined();
  });

  it('returns undefined outside any ladder', () => {
    expect(adjacentVariant('Barbell_Squat', 1)).toBeUndefined();
  });
});

describe('stepOf / ladderForExercise', () => {
  it('locates an exercise in its ladder', () => {
    expect(stepOf('Pullups')).toEqual({ index: 2, total: 6 });
    expect(ladderForExercise('Pullups')?.id).toBe('pull-up');
  });

  it('is undefined outside any ladder', () => {
    expect(stepOf('Barbell_Squat')).toBeUndefined();
    expect(ladderForExercise('Barbell_Squat')).toBeUndefined();
  });
});
