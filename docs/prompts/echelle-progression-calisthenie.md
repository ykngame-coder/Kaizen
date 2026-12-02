# Prompt — Échelle de progression calisthénie (variantes faciles ↔ dures)

> **Problème** : les programmes au poids du corps (ex. « Calisthénie 3 jours »,
> `prog-calisthenics-supotsu`) ne contiennent que les mouvements de **base**. Les
> variantes plus faciles/dures ne vivent que dans le **texte des notes** → un
> utilisateur qui a progressé (ou qui débute) n'a **aucun moyen structuré** de
> savoir quelle variante faire, ni de « monter de niveau ». En calisthénie, la
> progression se fait **par difficulté de mouvement**, pas par ajout de charge.
>
> **But** : donner à chaque mouvement une **échelle de progression** ordonnée
> (facile → dur), permettre à l'utilisateur de **descendre/monter d'un cran** dans
> la séance, **mémoriser son niveau** par mouvement, et **suggérer** de monter
> quand il maîtrise le cran actuel. Cohérent avec « aucune boîte noire » : l'app
> explique *pourquoi* elle propose de changer (Observation → Analyse → Action).
>
> Réutilise l'existant. Moteurs **purs** et testés. i18n dès l'écriture
> (fr/en/es/pt/de). Branche `claude/spot-wellness-app-r6l5bj` uniquement.

```
Implémente une « échelle de progression » (progression ladder) pour les mouvements
au poids du corps, et câble-la dans la création, le suivi (runner) et le détail de
séance. Objectif : l'utilisateur part du mouvement de base, et l'app lui permet de
choisir une variante plus facile ou plus dure, retient son niveau, et lui suggère
de progresser quand il a maîtrisé le cran courant.

============================================================
1) DONNÉES — l'échelle (structure explicite, PAS dérivée)
============================================================
Le type Exercise (apps/mobile/src/features/exercises/catalog.ts) n'a AUCUNE notion
de famille/variante → il faut une structure curée.

- Crée packages/shared/src/progressionLadders.ts :
  export interface ProgressionStep { exerciseId: string; level: number; /* 1 = plus facile */ hint?: string }
  export interface ProgressionLadder { id: string; label: string; pattern: 'push'|'dip'|'pike'|'squat'|'lunge'|'hinge'|'pull'|'row'|'core'; steps: ProgressionStep[] }
  export const PROGRESSION_LADDERS: ProgressionLadder[] = [ ... ]  // cf. §4
  + helpers PURS :
    ladderForExercise(exerciseId): ProgressionLadder | undefined
    adjacentVariant(exerciseId, dir: 1 | -1): string | undefined   // cran + / -
    stepOf(exerciseId): { index: number; total: number } | undefined // « Niveau 3/6 »
- Les steps référencent des IDs RÉELS du catalogue (exercises.data.json). Les
  variantes manquantes (cf. §3) doivent d'abord être AJOUTÉES au catalogue, sinon
  ne les mets pas dans l'échelle.
- Tests Vitest : chaque exerciseId d'une échelle existe dans le catalogue ; pas de
  doublon de level dans une échelle ; adjacentVariant borne correctement (undefined
  en haut/bas) ; stepOf cohérent.

============================================================
2) MOTEUR — suggestion de montée de niveau (pur, testé)
============================================================
Fichier packages/engines/src/training.ts (à côté de suggestProgression, qui gère la
double progression EN CHARGE — ici c'est la progression EN VARIANTE).
- Ajoute suggestVariantProgression(input): { action: 'level_up' | 'hold' | 'level_down';
  nextExerciseId?: string; rationale: string } à partir de :
  l'historique des dernières séances du mouvement (reps réalisées vs cible par série),
  la position dans l'échelle (adjacentVariant), et un seuil clair.
  Règle recommandée (éditable) : si TOUTES les séries atteignent le HAUT de la
  fourchette de reps 2 séances de suite → 'level_up' vers adjacentVariant(+1) ;
  si l'utilisateur échoue sous le BAS de la fourchette 2 séances → 'level_down'.
- rationale = texte « boîte blanche » (ex. « 2× 4×12 atteints → prêt pour {variante} »).
  Clé i18n, pas de texte en dur. Tests Vitest sur les 3 branches + bornes d'échelle.

============================================================
3) CATALOGUE — ajouter les skills calisthéniques manquants
============================================================
Le catalogue (free-exercise-db) est orienté salle ; il MANQUE des variantes clés
poids du corps. Ajoute-les proprement (ne PAS éditer exercises.data.json, qui est
un miroir amont régénérable) :
- Dans l'app : crée apps/mobile/src/features/exercises/calisthenicsSupplement.ts sur
  le modèle de hyroxSupplement.ts (même shape Exercise, images null si absentes), et
  concatène-le dans EXERCISES (catalog.ts) comme HYROX_SUPPLEMENT.
- Pour le backend (parité catalogue, pour que les seeds SQL puissent les référencer) :
  un fichier supabase/manual/AAAA-MM-JJ-calisthenics-exercises.sql qui insère ces
  mêmes IDs dans public.exercises (insert ... on conflict (id) do nothing), comme
  l'en-tête « 0. mouvements absents » des seeds existants.
Variantes à ajouter (IDs proposés, adapte si besoin) :
  'Pike_Push-Up' (épaules, pike au sol), 'Archer_Push-Up', 'One-Arm_Push-Up',
  'Pistol_Squat' (poids du corps — le catalogue n'a que KB/Smith/Barbell),
  'Archer_Pull-Up', 'Nordic_Hamstring_Curl', 'Toes_To_Bar', 'Hanging_Knee_Raise'.
  (Alternative plus riche : brancher wger — voir docs/prompts/exercices-wger.md —
   qui contient beaucoup de ces mouvements multilingues ; dans ce cas, mappe-les
   plutôt que de les saisir à la main.)

============================================================
4) CONTENU DES ÉCHELLES (facile → dur ; [AJOUT] = à créer en §3)
============================================================
Pompes (push)      : Incline_Push-Up → Incline_Push-Up_Medium → Pushups →
                     Decline_Push-Up → Push-Ups_-_Close_Triceps_Position (diamant) →
                     [AJOUT] Archer_Push-Up → [AJOUT] One-Arm_Push-Up
Dips (dip)         : Bench_Dips → Dips_-_Triceps_Version → Parallel_Bar_Dip →
                     Ring_Dips → Weighted_Bench_Dip
Épaules (pike)     : [AJOUT] Pike_Push-Up → Handstand_Push-Ups (mur) →
                     (freestanding = note, hors catalogue)
Squat (squat)      : Bodyweight_Squat → Split_Squats → Suspended_Split_Squat →
                     [AJOUT] Pistol_Squat
Fentes (lunge)     : Bodyweight_Walking_Lunge → Split_Squats → Split_Jump (plyo, existe)
Pont/ischios (hinge): Butt_Lift_Bridge → Single_Leg_Glute_Bridge → [AJOUT] Nordic_Hamstring_Curl
Tractions (pull)   : Band_Assisted_Pull-Up → Pullups → Wide-Grip_Rear_Pull-Up →
                     [AJOUT] Archer_Pull-Up → Weighted_Pull_Ups → Muscle_Up
Rowing (row)       : Inverted_Row → Bodyweight_Mid_Row → Inverted_Row_with_Straps
Tractions supi (pull): Band_Assisted_Pull-Up → Chin-Up → Weighted_Pull_Ups
Core (core)        : Bent-Knee_Hip_Raise → Flat_Bench_Lying_Leg_Raise →
                     [AJOUT] Hanging_Knee_Raise → Hanging_Leg_Raise → Hanging_Pike →
                     [AJOUT] Toes_To_Bar
Vérifie chaque ID non-[AJOUT] contre exercises.data.json avant de figer l'échelle.

============================================================
5) MÉMOIRE DU NIVEAU — par utilisateur et par mouvement
============================================================
Pour qu'un utilisateur « au-dessus des bases » retrouve SA variante quand la séance
se rejoue (le programme répète les mêmes séances chaque semaine) :
- Store persistant par utilisateur : map { ladderId -> exerciseId choisi }
  (ex. clé supotsu.exerciseLevels.<userId> ; même mécanique que le store favoris de
  creation-suivi-seance.md). Offline-first, pas de migration obligatoire.
- À l'affichage d'une séance : si un exercice appartient à une échelle ET que
  l'utilisateur a un niveau mémorisé pour cette échelle, proposer/pré-sélectionner
  SA variante (sans réécrire le template du programme — surcouche côté utilisateur).

============================================================
6) UI — descendre/monter de cran + suggestion
============================================================
Réutilise les composants/tokens existants. Nouvelles chaînes via t() (5 langues).
- Détail de séance (WorkoutDetailScreen) & runner (workout/[id]/run.tsx,
  CircuitRunnerScreen) : sur un exercice qui a une échelle, afficher la position
  « Niveau 3/6 » + deux actions « Trop facile ↑ » / « Trop dur ↓ » qui remplacent
  l'exercice par adjacentVariant(±1) et mémorisent le choix (§5).
- Création (SessionBlocksEditor) : même sélecteur de variante au choix d'un exo.
- Suggestion : quand suggestVariantProgression renvoie 'level_up', afficher une
  bannière douce « Prêt à passer à {variante} ? » avec le rationale (boîte blanche),
  acceptable d'un tap. Jamais imposé.
- Le programme « Calisthénie 3 jours » : ses notes de séance mentionnent déjà les
  régressions/progressions — garde-les, elles deviennent le fallback texte.

============================================================
QUALITÉ & RÈGLES
============================================================
- Moteurs PURS (ladders + suggestVariantProgression) sans dépendance UI, testés Vitest.
- pnpm typecheck && pnpm lint && pnpm test verts ; pnpm --filter @supotsu/mobile export:web OK.
- i18n : toute chaîne visible dans fr/en/es/pt/de.
- Catalogue : ne pas éditer exercises.data.json ; passer par calisthenicsSupplement.ts
  (app) + insert SQL on conflict do nothing (backend). Ne jamais toucher la clé
  Supabase service_role.
- Branche claude/spot-wellness-app-r6l5bj uniquement ; git pull --rebase avant push.
- Pas de PR sauf demande.
- L'apparence change → APERÇU VISUEL : sélecteur de variante (Niveau x/n, ↑/↓) dans
  le runner + bannière de suggestion de montée de niveau.

DÉCISIONS ACTÉES :
- Progression calisthénie = par VARIANTE (échelle), distincte de la double
  progression en charge (suggestProgression existante).
- Niveau mémorisé par utilisateur et par mouvement (surcouche, ne réécrit pas le template).
- Suggestion de montée de niveau proposée, jamais imposée, avec rationale explicite.
- Variantes avancées manquantes ajoutées via supplément catalogue (app) + insert SQL
  (backend), ou via wger si on branche cette source.
```
