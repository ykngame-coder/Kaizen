import type { SupotsuClient } from '../client';
import type { Database } from '../generated/database.types';
import { fetchAllPages } from '../paginate';

export type WorkoutRow = Database['public']['Tables']['workouts']['Row'];
export type WorkoutInsertRow = Database['public']['Tables']['workouts']['Insert'];
export type WorkoutSetInsertRow = Database['public']['Tables']['workout_sets']['Insert'];
export type WorkoutBlockRow = Database['public']['Tables']['workout_blocks']['Row'];
export type WorkoutBlockInsertRow = Database['public']['Tables']['workout_blocks']['Insert'];

/** Insert a workout and its sets; returns the created workout. */
export async function insertWorkout(
  client: SupotsuClient,
  input: WorkoutInsertRow,
  sets: Omit<WorkoutSetInsertRow, 'workout_id'>[],
): Promise<WorkoutRow> {
  const { data, error } = await client.from('workouts').insert(input).select('*').single();
  if (error) throw error;
  if (sets.length > 0) {
    const { error: setError } = await client
      .from('workout_sets')
      .insert(sets.map((s) => ({ ...s, workout_id: data.id })));
    if (setError) throw setError;
  }
  return data;
}

/**
 * Create a session made of one or more ordered blocks (AMRAP/EMOM/Pour le
 * temps/strength) — each block's exercises are its own workout_sets rows,
 * tagged with block_id. Sequential inserts (workout, then each block, then
 * that block's sets) rather than one giant statement: a session is created
 * once by hand, not in a hot loop, and this keeps error attribution clear
 * (which block failed) over a marginal round-trip savings.
 */
export async function insertWorkoutWithBlocks(
  client: SupotsuClient,
  workout: WorkoutInsertRow,
  blocks: {
    format: WorkoutBlockRow['format'];
    /** AMRAP cap, EMOM interval, or Tabata work duration. */
    timeCapSec?: number;
    /** Tabata rest. */
    restSec?: number;
    targetRounds?: number;
    sets: Omit<WorkoutSetInsertRow, 'workout_id' | 'block_id'>[];
  }[],
): Promise<WorkoutRow> {
  const { data: workoutRow, error } = await client.from('workouts').insert(workout).select('*').single();
  if (error) throw error;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    const { data: blockRow, error: blockError } = await client
      .from('workout_blocks')
      .insert({
        workout_id: workoutRow.id,
        order: i,
        format: b.format,
        time_cap_sec: b.timeCapSec ?? null,
        rest_sec: b.restSec ?? null,
        target_rounds: b.targetRounds ?? null,
      })
      .select('*')
      .single();
    if (blockError) throw blockError;

    if (b.sets.length > 0) {
      const { error: setError } = await client
        .from('workout_sets')
        .insert(b.sets.map((s) => ({ ...s, workout_id: workoutRow.id, block_id: blockRow.id })));
      if (setError) throw setError;
    }
  }

  return workoutRow;
}

/** A session's blocks, in order. */
export async function listBlocksForWorkout(client: SupotsuClient, workoutId: string): Promise<WorkoutBlockRow[]> {
  const { data, error } = await client
    .from('workout_blocks')
    .select('*')
    .eq('workout_id', workoutId)
    .order('order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** One block's exercises, in order (RLS scopes workout_blocks/workout_sets to the caller's own workouts). */
export async function listSetsForBlock(client: SupotsuClient, blockId: string): Promise<WorkoutSetRow[]> {
  const { data, error } = await client
    .from('workout_sets')
    .select('*')
    .eq('block_id', blockId)
    .order('order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Séries réellement faites (cochées) sur ces exercices, les plus récentes
 * d'abord. Bornée : un select non borné sur workout_sets bute en silence sur
 * le plafond de 1000 lignes de PostgREST. RLS limite aux séances de l'appelant.
 */
export async function listCompletedSetsForExercises(
  client: SupotsuClient,
  exerciseIds: string[],
  limit = 300,
): Promise<WorkoutSetRow[]> {
  if (exerciseIds.length === 0) return [];
  const { data, error } = await client
    .from('workout_sets')
    .select('*')
    .in('exercise_id', exerciseIds)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

/** Record a finished timed block's result (rounds completed / elapsed time). */
export async function updateBlockResult(
  client: SupotsuClient,
  blockId: string,
  result: { completedRounds?: number; resultTimeSec?: number },
): Promise<WorkoutBlockRow> {
  const { data, error } = await client
    .from('workout_blocks')
    .update({
      completed_rounds: result.completedRounds ?? null,
      result_time_sec: result.resultTimeSec ?? null,
    })
    .eq('id', blockId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Insert imported workouts (e.g. Garmin FIT strength sets) and their sets,
 * deduped on (user_id, external_id) — re-importing the same export is a
 * no-op instead of doubling every set's volume. One upsert + one insert for
 * the whole batch, not two sequential round-trips per workout: a real
 * multi-year Garmin export can carry hundreds of past strength sessions, and
 * awaiting each one in turn made that import slow and — worse — meant a
 * single transient network error anywhere in the sequence aborted the entire
 * import with no partial progress. Returns how many workouts were newly
 * created (existing ones are skipped, not double-inserted).
 */
export async function upsertImportedWorkouts(
  client: SupotsuClient,
  workouts: (WorkoutInsertRow & { external_id: string })[],
  setsByExternalId: Map<string, Omit<WorkoutSetInsertRow, 'workout_id'>[]>,
): Promise<number> {
  if (workouts.length === 0) return 0;
  const { data, error } = await client
    .from('workouts')
    .upsert(workouts, { onConflict: 'user_id,external_id', ignoreDuplicates: true })
    .select('id, external_id');
  if (error) throw error;
  const created = data ?? [];
  const allSets = created.flatMap((row) =>
    (setsByExternalId.get(row.external_id ?? '') ?? []).map((s) => ({ ...s, workout_id: row.id })),
  );
  if (allSets.length > 0) {
    const { error: setError } = await client.from('workout_sets').insert(allSets);
    if (setError) throw setError;
  }
  return created.length;
}

/** The user's logged sets (exercise id + parent workout), for the muscle map. */
export async function listWorkoutSetsForUser(
  client: SupotsuClient,
  _userId: string,
): Promise<{ workoutId: string; exerciseId: string }[]> {
  // RLS scopes workout_sets to the caller's own workouts.
  const { data, error } = await client.from('workout_sets').select('workout_id, exercise_id');
  if (error) throw error;
  return (data ?? []).map((r) => ({ workoutId: r.workout_id, exerciseId: r.exercise_id }));
}

/** Detailed logged set: exercise, reps, load and its parent workout. */
export interface LoggedSet {
  workoutId: string;
  exerciseId: string;
  order: number;
  reps: number | null;
  weightKg: number | null;
}

/** All of the user's logged sets with reps/load, for progression suggestions. */
export async function listLoggedSets(client: SupotsuClient, _userId: string): Promise<LoggedSet[]> {
  // RLS scopes workout_sets to the caller's own workouts. Paginé : un seul
  // select est tronqué en silence à 1000 lignes, que ce volume atteint vite
  // (un programme de 8 semaines en pose déjà plusieurs centaines).
  const data = await fetchAllPages((from, to) =>
    client
      .from('workout_sets')
      .select('id, workout_id, exercise_id, order, reps, weight_kg')
      .order('id', { ascending: true })
      .range(from, to),
  );
  return data.map((r) => ({
    workoutId: r.workout_id,
    exerciseId: r.exercise_id,
    order: r.order,
    reps: r.reps,
    weightKg: r.weight_kg,
  }));
}

/** List the user's workouts, most recent first. */
export async function listWorkouts(client: SupotsuClient, userId: string): Promise<WorkoutRow[]> {
  // Paginé : les séances importées (Garmin, HealthKit) dépassent vite le
  // plafond silencieux de 1000 lignes. `id` départage les created_at égaux,
  // sans quoi deux pages pourraient se chevaucher.
  return fetchAllPages((from, to) =>
    client
      .from('workouts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to),
  );
}

/** Insert a single planned session (no sets yet); returns the created row. */
export async function insertPlannedWorkout(
  client: SupotsuClient,
  input: Omit<WorkoutInsertRow, 'status'>,
): Promise<WorkoutRow> {
  const { data, error } = await client
    .from('workouts')
    .insert({ ...input, status: 'planned' })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** The user's planned sessions, soonest first (past-due planned included). */
export async function listPlannedWorkouts(
  client: SupotsuClient,
  userId: string,
): Promise<WorkoutRow[]> {
  const { data, error } = await client
    .from('workouts')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'planned')
    .order('planned_for', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

/** Update a workout's status (e.g. mark a planned session done or skipped). */
export async function updateWorkoutStatus(
  client: SupotsuClient,
  workoutId: string,
  status: WorkoutRow['status'],
  completedAt?: string | null,
  /** Effort ressenti et durée mesurée, renseignés à la fin d'une séance. */
  finish?: { rpe?: number; durationSec?: number },
): Promise<WorkoutRow> {
  const patch: Database['public']['Tables']['workouts']['Update'] = { status };
  if (completedAt !== undefined) patch.completed_at = completedAt;
  if (finish?.rpe !== undefined) patch.rpe = finish.rpe;
  if (finish?.durationSec !== undefined) patch.duration_sec = finish.durationSec;
  const { data, error } = await client
    .from('workouts')
    .update(patch)
    .eq('id', workoutId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** Attach a connected watch's avg/max heart rate to a completed workout — RLS scopes it to the owner. Never called with a summary the caller hasn't already computed as non-null. */
export async function updateWorkoutHeartRate(
  client: SupotsuClient,
  workoutId: string,
  summary: { avgHeartRate: number; maxHeartRate: number },
): Promise<WorkoutRow> {
  const { data, error } = await client
    .from('workouts')
    .update({ avg_heart_rate: summary.avgHeartRate, max_heart_rate: summary.maxHeartRate })
    .eq('id', workoutId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** Delete a workout (RLS scopes to the owner). */
export async function deleteWorkout(client: SupotsuClient, workoutId: string): Promise<void> {
  const { error } = await client.from('workouts').delete().eq('id', workoutId);
  if (error) throw error;
}

export type WorkoutSetRow = Database['public']['Tables']['workout_sets']['Row'];

/** The sets belonging to one specific workout, in order — for a session's editable detail view (RLS scopes workout_sets to the caller's own workouts). */
export async function listSetsForWorkout(client: SupotsuClient, workoutId: string): Promise<WorkoutSetRow[]> {
  const { data, error } = await client
    .from('workout_sets')
    .select('*')
    .eq('workout_id', workoutId)
    .order('order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Update a workout's editable fields (name/notes) — not status, use updateWorkoutStatus for that. */
export async function updateWorkout(
  client: SupotsuClient,
  workoutId: string,
  patch: { name?: string; notes?: string | null },
): Promise<WorkoutRow> {
  const { data, error } = await client.from('workouts').update(patch).eq('id', workoutId).select('*').single();
  if (error) throw error;
  return data;
}

/** Replace a workout's sets wholesale (delete then insert) — simplest correct way to persist an edited exercise/rep list without diffing. */
export async function replaceWorkoutSets(
  client: SupotsuClient,
  workoutId: string,
  sets: Omit<WorkoutSetInsertRow, 'workout_id'>[],
): Promise<void> {
  const { error: delError } = await client.from('workout_sets').delete().eq('workout_id', workoutId);
  if (delError) throw delError;
  if (sets.length === 0) return;
  const { error: insError } = await client.from('workout_sets').insert(sets.map((s) => ({ ...s, workout_id: workoutId })));
  if (insError) throw insError;
}

/**
 * Replace a workout's blocks (and each block's sets) wholesale — same
 * delete-then-insert approach as replaceWorkoutSets, block-aware version.
 * Deleting workout_blocks cascades to their workout_sets rows; any
 * leftover blockless sets (e.g. the workout used to be flat) are cleared
 * too so the workout ends up purely block-structured.
 */
export async function replaceWorkoutBlocks(
  client: SupotsuClient,
  workoutId: string,
  blocks: {
    format: WorkoutBlockRow['format'];
    /** AMRAP cap, EMOM interval, or Tabata work duration. */
    timeCapSec?: number;
    /** Tabata rest. */
    restSec?: number;
    targetRounds?: number;
    sets: Omit<WorkoutSetInsertRow, 'workout_id' | 'block_id'>[];
  }[],
): Promise<void> {
  const { error: delBlocksError } = await client.from('workout_blocks').delete().eq('workout_id', workoutId);
  if (delBlocksError) throw delBlocksError;
  const { error: delSetsError } = await client.from('workout_sets').delete().eq('workout_id', workoutId);
  if (delSetsError) throw delSetsError;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    const { data: blockRow, error: blockError } = await client
      .from('workout_blocks')
      .insert({
        workout_id: workoutId,
        order: i,
        format: b.format,
        time_cap_sec: b.timeCapSec ?? null,
        rest_sec: b.restSec ?? null,
        target_rounds: b.targetRounds ?? null,
      })
      .select('*')
      .single();
    if (blockError) throw blockError;

    if (b.sets.length > 0) {
      const { error: setError } = await client
        .from('workout_sets')
        .insert(b.sets.map((s) => ({ ...s, workout_id: workoutId, block_id: blockRow.id })));
      if (setError) throw setError;
    }
  }
}

/** What the user actually did on one set. Never touches planned_reps/planned_weight_kg. */
export interface SetLogPatch {
  reps?: number;
  weightKg?: number;
  rpe?: number;
  rir?: number;
  /** Hyrox: the distance achieved, logged once a time-target station's countdown ends. */
  distanceM?: number;
  /** Hyrox: the time a distance-target station took, measured by the runner's clock. */
  durationSec?: number;
  completedAt: string;
  /** L'exercice réellement fait, s'il diffère du prévu (mode maison, variante d'échelle). */
  exerciseId?: string;
}

/** Record a performed set. RLS scopes the update to the owner through the parent workout. */
export async function updateSetLog(
  client: SupotsuClient,
  setId: string,
  done: SetLogPatch,
): Promise<WorkoutSetRow> {
  const { data, error } = await client
    .from('workout_sets')
    .update({
      reps: done.reps ?? null,
      weight_kg: done.weightKg ?? null,
      rpe: done.rpe ?? null,
      rir: done.rir ?? null,
      completed_at: done.completedAt,
      // Unlike the fields above, distance/duration are NOT reset to null when
      // absent: whichever of the two is this station's fixed target (set at
      // creation, never part of a log call) must survive. Omitting the key
      // entirely — not `?? null` — is what makes Postgrest leave the column
      // untouched.
      ...(done.distanceM !== undefined ? { distance_m: done.distanceM } : {}),
      ...(done.durationSec !== undefined ? { duration_sec: done.durationSec } : {}),
      ...(done.exerciseId !== undefined ? { exercise_id: done.exerciseId } : {}),
    })
    .eq('id', setId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Undo a set's log — the user unticked it. reps/weight_kg go back to the
 * planned values rather than null, so the row keeps showing what is still to
 * be done; planned_* was never modified, so nothing is lost either way.
 */
export async function clearSetLog(client: SupotsuClient, setId: string): Promise<WorkoutSetRow> {
  const { data: current, error: readError } = await client
    .from('workout_sets')
    .select('*')
    .eq('id', setId)
    .single();
  if (readError) throw readError;

  const { data, error } = await client
    .from('workout_sets')
    .update({
      reps: current.planned_reps ?? current.reps,
      weight_kg: current.planned_weight_kg ?? current.weight_kg,
      rpe: null,
      rir: null,
      completed_at: null,
    })
    .eq('id', setId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** Append sets to an existing workout (the runner's warm-up ramp). */
export async function insertWorkoutSets(
  client: SupotsuClient,
  workoutId: string,
  sets: Omit<WorkoutSetInsertRow, 'workout_id'>[],
): Promise<WorkoutSetRow[]> {
  if (sets.length === 0) return [];
  const { data, error } = await client
    .from('workout_sets')
    .insert(sets.map((s) => ({ ...s, workout_id: workoutId })))
    .select('*');
  if (error) throw error;
  return data;
}
