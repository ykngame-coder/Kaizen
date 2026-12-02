import { describe, expect, it } from 'vitest';
import type { SetEntry } from '@supotsu/core';
import { suggestVariantProgression } from './training';

const done = (plannedReps: number, reps: number, extra: Partial<SetEntry> = {}): SetEntry => ({
  id: `s${Math.random()}`,
  workoutId: 'w',
  exerciseId: 'Pushups',
  order: 0,
  plannedReps,
  reps,
  completedAt: '2026-12-01T10:00:00Z',
  ...extra,
});

const session = (...reps: number[]): SetEntry[] => reps.map((r) => done(12, r));
const neighbours = { harderExerciseId: 'Decline_Push-Up', easierExerciseId: 'Incline_Push-Up' };

describe('suggestVariantProgression', () => {
  it('levels up after two sessions with every set at target', () => {
    const s = suggestVariantProgression({ sessions: [session(12, 12, 13, 12), session(12, 12, 12, 12)], ...neighbours });
    expect(s.action).toBe('level_up');
    expect(s.nextExerciseId).toBe('Decline_Push-Up');
    expect(s.rationale).toEqual({ kind: 'mastered', sessions: 2, sets: 4, target: 12, unit: 'reps' });
  });

  it('holds when only the latest session is mastered', () => {
    const s = suggestVariantProgression({ sessions: [session(12, 12, 12, 12), session(12, 11, 10, 9)], ...neighbours });
    expect(s).toEqual({ action: 'hold', rationale: { kind: 'keepWorking' } });
  });

  it('levels down after two sessions under 60 % of the planned volume', () => {
    const s = suggestVariantProgression({ sessions: [session(6, 5, 4, 4), session(7, 5, 5, 3)], ...neighbours });
    expect(s.action).toBe('level_down');
    expect(s.nextExerciseId).toBe('Incline_Push-Up');
    expect(s.rationale).toEqual({ kind: 'struggling', sessions: 2, completionPct: 41 });
  });

  it('holds at the top and bottom of the ladder', () => {
    expect(suggestVariantProgression({ sessions: [session(12, 12), session(12, 12)] }).rationale).toEqual({ kind: 'topOfLadder' });
    expect(suggestVariantProgression({ sessions: [session(2, 2), session(2, 2)] }).rationale).toEqual({ kind: 'bottomOfLadder' });
  });

  it('needs enough evaluable sessions', () => {
    const s = suggestVariantProgression({ sessions: [session(12, 12)], ...neighbours });
    expect(s.rationale).toEqual({ kind: 'notEnoughData', sessions: 1, required: 2 });
  });

  it('ignores warm-ups, unticked sets and sets without a plan', () => {
    const noisy = [
      ...session(12, 12),
      done(12, 3, { isWarmup: true }),
      done(12, 0, { completedAt: undefined }),
      done(undefined as unknown as number, 1, { plannedReps: undefined }),
    ];
    expect(suggestVariantProgression({ sessions: [noisy, session(12, 12)], ...neighbours }).action).toBe('level_up');
  });

  it('judges timed holds on duration', () => {
    const hold = (sec: number): SetEntry => done(0, 0, { plannedReps: undefined, reps: undefined, plannedDurationSec: 40, durationSec: sec });
    const s = suggestVariantProgression({ sessions: [[hold(40), hold(45)], [hold(40), hold(40)]], ...neighbours });
    expect(s.rationale).toEqual({ kind: 'mastered', sessions: 2, sets: 2, target: 40, unit: 'sec' });
  });
});
