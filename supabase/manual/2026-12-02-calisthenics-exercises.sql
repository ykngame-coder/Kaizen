-- Variantes au poids du corps absentes de free-exercise-db, pour les échelles
-- de progression (packages/shared/src/progressionLadders.ts). Mêmes ids que
-- apps/mobile/src/features/exercises/calisthenicsSupplement.ts : sets.exercise_id
-- a une clé étrangère vers public.exercises, donc sans ces lignes, enregistrer
-- une série sur une de ces variantes échoue.
--
-- Rejouable sans risque (on conflict do nothing). À exécuter dans l'éditeur SQL
-- Supabase (projet vocumsjilhdmzilokhlq) AVANT de livrer le build qui contient
-- les échelles.

insert into public.exercises (id, name, category, primary_muscles, secondary_muscles, equipment, level)
values
  ('Archer_Push-Up', 'Archer Push-Up', 'strength', '{chest}', '{triceps,shoulders}', '{Poids du corps}', 'advanced'),
  ('One-Arm_Push-Up', 'One-Arm Push-Up', 'strength', '{chest}', '{triceps,shoulders,core}', '{Poids du corps}', 'advanced'),
  ('Pike_Push-Up', 'Pike Push-Up', 'strength', '{shoulders}', '{triceps}', '{Poids du corps}', 'intermediate'),
  ('Bulgarian_Split_Squat', 'Bulgarian Split Squat', 'strength', '{quads}', '{glutes,hamstrings}', '{Poids du corps}', 'intermediate'),
  ('Pistol_Squat', 'Pistol Squat', 'strength', '{quads}', '{glutes,core}', '{Poids du corps}', 'advanced'),
  ('Negative_Pull-Up', 'Negative Pull-Up', 'strength', '{back}', '{biceps}', '{Poids du corps}', 'beginner'),
  ('Archer_Pull-Up', 'Archer Pull-Up', 'strength', '{back}', '{biceps}', '{Poids du corps}', 'advanced'),
  ('Hanging_Knee_Raise', 'Hanging Knee Raise', 'strength', '{core}', '{}', '{Poids du corps}', 'beginner')
on conflict (id) do nothing;
