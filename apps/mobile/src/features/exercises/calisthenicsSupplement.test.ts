import { describe, expect, it } from 'vitest';
import { PROGRESSION_LADDERS } from '@supotsu/shared';
import data from './exercises.data.json';
import { CALISTHENICS_SUPPLEMENT } from './calisthenicsSupplement';
import { EXERCISES } from './catalog';

describe('CALISTHENICS_SUPPLEMENT', () => {
  it('does not shadow an upstream free-exercise-db id', () => {
    const upstream = new Set((data as { id: string }[]).map((e) => e.id));
    for (const e of CALISTHENICS_SUPPLEMENT) expect(upstream.has(e.id)).toBe(false);
  });

  it('covers every step of every progression ladder', () => {
    const ids = new Set(EXERCISES.map((e) => e.id));
    const missing = PROGRESSION_LADDERS.flatMap((l) => l.steps).filter((id) => !ids.has(id));
    expect(missing).toEqual([]);
  });
});
