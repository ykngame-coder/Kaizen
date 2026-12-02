-- "Calisthénie 3 jours" (prog-calisthenics-supotsu) — programme catalogue au
-- poids du corps, même mécanisme que Push Pull Legs / Prépa Hyrox : de vraies
-- séances publiques (user_sessions / user_session_blocks / user_session_exercises)
-- sous le compte catalogue Supotsu, reliées au programme via program_sessions.
--
-- Split Poussée / Jambes-Gainage / Tirage, rejoué chaque semaine sur 8 semaines
-- (3 séances/semaine). Progression par variante (régression ↔ progression) notée
-- dans chaque séance plutôt que par ajout de charge.
--
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL Supabase (projet vocumsjilhdmzilokhlq).
-- Tous les exercices référencés existent déjà dans public.exercises
-- (free-exercise-db, équipement « Poids du corps ») — aucun insert de mouvement.

with
  -- ---------------------------------------------------------------------
  -- Séance 1 : Poussée (pecs, épaules, triceps)
  -- ---------------------------------------------------------------------
  push_session as (
    insert into public.user_sessions (user_id, name, notes, visibility)
    values (
      '856935cf-dd45-43d7-a42c-b11f6b230886', 'Poussée (calisthénie)',
      'Échauffement 5-8 min (cercles d''épaules, poignets, quelques pompes genoux). Tempo contrôlé, 2 s en descente, amplitude complète ; garde 1-2 reps en réserve. Régressions : pompes inclinées (mains surélevées), dips sur banc (pieds au sol), pike mains surélevées à la place du handstand. Progressions : pompes déclinées/diamant, dips lestés, handstand push-up au mur.',
      'public'
    )
    returning id
  ),
  push_block as (
    insert into public.user_session_blocks (session_id, "order", format)
    select id, 0, 'strength' from push_session
    returning id as block_id, session_id
  ),
  push_spec (exercise_id, sets, reps, duration_sec, ord) as (
    values
      ('Pushups', 4, 12, null::int, 0),
      ('Dips_-_Triceps_Version', 3, 10, null, 1),
      ('Handstand_Push-Ups', 3, 5, null, 2),
      ('Pushups_Close_and_Wide_Hand_Positions', 2, 12, null, 3),
      ('Plank', 3, null, 40, 4)
  ),
  push_exercises as (
    insert into public.user_session_exercises (session_id, block_id, exercise_id, "order", reps, duration_sec)
    select b.session_id, b.block_id, s.exercise_id, (s.ord * 100) + gs - 1, s.reps::int, s.duration_sec::int
    from push_block b
    cross join push_spec s
    cross join lateral generate_series(1, s.sets) as gs
    returning 1
  ),

  -- ---------------------------------------------------------------------
  -- Séance 2 : Jambes + Gainage
  -- ---------------------------------------------------------------------
  legs_session as (
    insert into public.user_sessions (user_id, name, notes, visibility)
    values (
      '856935cf-dd45-43d7-a42c-b11f6b230886', 'Jambes & Gainage',
      'Échauffement 5-8 min (squats lents, rotations de hanches). Amplitude complète, descente contrôlée. Régressions : squat sur chaise, fentes statiques, pont 2 jambes. Progressions : squat bulgare / pistol assisté, fentes sautées, pont 1 jambe pieds surélevés. Mollets : sur une marche pour l''amplitude.',
      'public'
    )
    returning id
  ),
  legs_block as (
    insert into public.user_session_blocks (session_id, "order", format)
    select id, 0, 'strength' from legs_session
    returning id as block_id, session_id
  ),
  legs_spec (exercise_id, sets, reps, duration_sec, ord) as (
    values
      ('Bodyweight_Squat', 4, 20, null::int, 0),
      ('Bodyweight_Walking_Lunge', 3, 12, null, 1),
      ('Butt_Lift_Bridge', 3, 15, null, 2),
      ('Standing_Calf_Raises', 3, 20, null, 3),
      ('Mountain_Climbers', 3, null, 40, 4),
      ('Bent-Knee_Hip_Raise', 3, 15, null, 5)
  ),
  legs_exercises as (
    insert into public.user_session_exercises (session_id, block_id, exercise_id, "order", reps, duration_sec)
    select b.session_id, b.block_id, s.exercise_id, (s.ord * 100) + gs - 1, s.reps::int, s.duration_sec::int
    from legs_block b
    cross join legs_spec s
    cross join lateral generate_series(1, s.sets) as gs
    returning 1
  ),

  -- ---------------------------------------------------------------------
  -- Séance 3 : Tirage (dos, biceps)
  -- ---------------------------------------------------------------------
  pull_session as (
    insert into public.user_sessions (user_id, name, notes, visibility)
    values (
      '856935cf-dd45-43d7-a42c-b11f6b230886', 'Tirage (calisthénie)',
      'Échauffement : rétractions scapulaires + suspensions passives. Régressions : tractions négatives ou avec élastique, rowing australien plus vertical (corps moins horizontal). Progressions : tractions lestées, rowing pieds surélevés, toes-to-bar. Il faut une barre de traction (ou un support pour se suspendre) et une barre basse / table solide pour le rowing australien.',
      'public'
    )
    returning id
  ),
  pull_block as (
    insert into public.user_session_blocks (session_id, "order", format)
    select id, 0, 'strength' from pull_session
    returning id as block_id, session_id
  ),
  pull_spec (exercise_id, sets, reps, duration_sec, ord) as (
    values
      ('Pullups', 4, 8, null::int, 0),
      ('Inverted_Row', 3, 12, null, 1),
      ('Chin-Up', 3, 8, null, 2),
      ('Scapular_Pull-Up', 2, 10, null, 3),
      ('Hanging_Leg_Raise', 3, 10, null, 4)
  ),
  pull_exercises as (
    insert into public.user_session_exercises (session_id, block_id, exercise_id, "order", reps, duration_sec)
    select b.session_id, b.block_id, s.exercise_id, (s.ord * 100) + gs - 1, s.reps::int, s.duration_sec::int
    from pull_block b
    cross join pull_spec s
    cross join lateral generate_series(1, s.sets) as gs
    returning 1
  ),

  -- ---------------------------------------------------------------------
  -- Le programme catalogue lui-même, publié.
  -- ---------------------------------------------------------------------
  program as (
    insert into public.programs (id, title, author, focus, level, weeks, sessions_per_week, description, price_cents, published)
    values (
      'prog-calisthenics-supotsu', 'Calisthénie 3 jours', 'Supotsu', 'strength', 'intermediate', 8, 3,
      'Programme au poids du corps sur 3 séances (Poussée / Jambes-Gainage / Tirage), rejouées chaque semaine pendant 8 semaines. Progression par variantes, matériel minimal (barre de traction + 2 appuis pour les dips).',
      0, true
    )
    returning id
  )

-- 8 semaines, les 3 mêmes séances rejouées chaque semaine (Poussée, Jambes, Tirage).
insert into public.program_sessions (program_id, session_id, week_number, "order")
select p.id, s.id, w.week_number, s.ord
from program p
cross join (values (1), (2), (3), (4), (5), (6), (7), (8)) as w(week_number)
cross join (
  select id, 0 as ord from push_session
  union all
  select id, 1 from legs_session
  union all
  select id, 2 from pull_session
) as s;
