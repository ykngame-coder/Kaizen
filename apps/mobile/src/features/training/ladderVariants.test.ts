import { describe, expect, it } from 'vitest';
import type { SetEntry } from '@supotsu/core';
import { applyLadderVariants, currentLadderLevels, sessionsForExercise } from './ladderVariants';

const set = (exerciseId: string, extra: Partial<SetEntry> = {}): SetEntry => ({
  id: `${exerciseId}-${extra.order ?? 0}`,
  workoutId: 'w',
  exerciseId,
  order: 0,
  ...extra,
});

describe('currentLadderLevels', () => {
  it('keeps the most recently completed variant per ladder', () => {
    const levels = currentLadderLevels([
      set('Pushups', { completedAt: '2026-11-20T10:00:00Z' }),
      set('Decline_Push-Up', { completedAt: '2026-11-27T10:00:00Z' }),
      set('Pullups', { completedAt: '2026-11-25T10:00:00Z' }),
    ]);
    expect(levels).toEqual({ 'push-up': 'Decline_Push-Up', 'pull-up': 'Pullups' });
  });

  it('ignores warm-ups, unticked sets and exercises outside any ladder', () => {
    const levels = currentLadderLevels([
      set('Incline_Push-Up', { completedAt: '2026-11-28T10:00:00Z', isWarmup: true }),
      set('Pushups'),
      set('Barbell_Squat', { completedAt: '2026-11-28T10:00:00Z' }),
    ]);
    expect(levels).toEqual({});
  });
});

describe('applyLadderVariants', () => {
  const plan = [set('Pushups', { order: 0 }), set('Pushups', { order: 1 }), set('Plank', { order: 2 })];

  it('applies the remembered level to the pending sets', () => {
    const out = applyLadderVariants(plan, { 'push-up': 'Decline_Push-Up' }, {});
    expect(out.map((s) => s.exerciseId)).toEqual(['Decline_Push-Up', 'Decline_Push-Up', 'Plank']);
  });

  it('lets an in-session choice win over the remembered level', () => {
    const out = applyLadderVariants(plan, { 'push-up': 'Decline_Push-Up' }, { 'push-up': 'Incline_Push-Up' });
    expect(out[0]!.exerciseId).toBe('Incline_Push-Up');
  });

  it('never rewrites a set already done', () => {
    const started = [set('Pushups', { order: 0, completedAt: '2026-12-02T10:00:00Z' }), set('Pushups', { order: 1 })];
    const out = applyLadderVariants(started, {}, { 'push-up': 'Incline_Push-Up' });
    expect(out.map((s) => s.exerciseId)).toEqual(['Pushups', 'Incline_Push-Up']);
  });

  it('leaves a session with several steps of one ladder as programmed', () => {
    const mixed = [set('Pushups'), set('Decline_Push-Up', { order: 1 })];
    expect(applyLadderVariants(mixed, { 'push-up': 'Incline_Push-Up' }, {})).toBe(mixed);
  });

  it('ignores a target from another ladder', () => {
    expect(applyLadderVariants(plan, { 'push-up': 'Pullups' }, {})).toBe(plan);
  });
});

describe('sessionsForExercise', () => {
  it('groups completed sets by workout, most recent first, without the live one', () => {
    const recent = [
      set('Pushups', { workoutId: 'old', completedAt: '2026-11-20T10:00:00Z' }),
      set('Pushups', { workoutId: 'new', completedAt: '2026-11-27T10:00:00Z' }),
      set('Pushups', { workoutId: 'new', order: 1, completedAt: '2026-11-27T10:02:00Z' }),
      set('Pushups', { workoutId: 'live', completedAt: '2026-12-02T10:00:00Z' }),
      set('Pullups', { workoutId: 'new', completedAt: '2026-11-27T10:10:00Z' }),
    ];
    const sessions = sessionsForExercise(recent, 'Pushups', 'live');
    expect(sessions.map((s) => [s[0]!.workoutId, s.length])).toEqual([
      ['new', 2],
      ['old', 1],
    ]);
  });
});
