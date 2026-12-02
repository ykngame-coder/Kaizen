/**
 * Noms français pour les mouvements de free-exercise-db qu'on met en avant.
 *
 * Le catalogue importé garde les libellés de la source, en anglais : un
 * programme de coach affichait « Running, Treadmill » en plein écran pendant la
 * séance. Le fichier de données reste un miroir 1:1 de la source amont (voir
 * hyroxSupplement.ts) ; la traduction se pose donc par-dessus, à la lecture.
 *
 * Seuls les mouvements réellement employés sont traduits — traduire les 873
 * entrées à la main vieillirait mal, et la bibliothèque affiche le nom d'origine
 * quand il n'y a pas mieux.
 */
export const FRENCH_EXERCISE_NAMES: Record<string, string> = {
  Running_Treadmill: 'Course sur tapis',
  Jogging_Treadmill: 'Footing sur tapis',
  Walking_Treadmill: 'Marche sur tapis',
  Rowing_Stationary: 'Rameur',
  Elliptical_Trainer: 'Vélo elliptique',
  Recumbent_Bike: 'Vélo allongé',
  Air_Bike: 'Vélo à air',
  Bodyweight_Squat: 'Squat au poids du corps',
  Chair_Squat: 'Squat sur chaise',
  Sled_Push: 'Poussée de traîneau',
  'Sled Pull': 'Tirage de traîneau',
  Farmers_Walk: 'Marche du fermier',
  Hip_Extension_with_Bands: 'Extension de hanche à l’élastique',
  Double_Leg_Butt_Kick: 'Talons-fesses',
  Single_Leg_Butt_Kick: 'Talons-fesses (unilatéral)',
  'Wall Ball Shot': 'Wall ball',
  'Burpee Broad Jump': 'Burpee saut en longueur',
  'High Knees': 'Montées de genoux',
  'Butt Kicks': 'Talons-fesses',
  // Calisthénie : mouvements du programme « Calisthénie 3 jours » et des
  // échelles de progression (progressionLadders.ts).
  Pushups: 'Pompes',
  'Incline_Push-Up': 'Pompes inclinées',
  'Decline_Push-Up': 'Pompes déclinées',
  'Push-Ups_-_Close_Triceps_Position': 'Pompes diamant',
  Pushups_Close_and_Wide_Hand_Positions: 'Pompes serrées / larges',
  'Archer_Push-Up': 'Pompes archer',
  'One-Arm_Push-Up': 'Pompes à un bras',
  Bench_Dips: 'Dips sur banc',
  'Dips_-_Triceps_Version': 'Dips (triceps)',
  Ring_Dips: 'Dips aux anneaux',
  'Pike_Push-Up': 'Pompes piquées (pike)',
  'Handstand_Push-Ups': 'Pompes en équilibre (mur)',
  Bulgarian_Split_Squat: 'Squat bulgare',
  Pistol_Squat: 'Pistol squat',
  Bodyweight_Walking_Lunge: 'Fentes marchées',
  Split_Jump: 'Fentes sautées',
  Butt_Lift_Bridge: 'Pont fessier',
  Single_Leg_Glute_Bridge: 'Pont fessier unilatéral',
  Natural_Glute_Ham_Raise: 'Nordic curl',
  Standing_Calf_Raises: 'Extensions mollets debout',
  'Negative_Pull-Up': 'Tractions négatives',
  'Band_Assisted_Pull-Up': 'Tractions avec élastique',
  Pullups: 'Tractions',
  'Archer_Pull-Up': 'Tractions archer',
  Weighted_Pull_Ups: 'Tractions lestées',
  Muscle_Up: 'Muscle-up',
  'Chin-Up': 'Tractions supination',
  'Scapular_Pull-Up': 'Tractions scapulaires',
  Suspended_Row: 'Rowing suspendu (sangles)',
  Inverted_Row: 'Rowing australien',
  Inverted_Row_with_Straps: 'Rowing australien aux sangles',
  'Bent-Knee_Hip_Raise': 'Relevé de bassin genoux pliés',
  Flat_Bench_Lying_Leg_Raise: 'Relevé de jambes allongé',
  Hanging_Knee_Raise: 'Relevé de genoux suspendu',
  Hanging_Leg_Raise: 'Relevé de jambes suspendu',
  Hanging_Pike: 'Relevé de jambes jusqu’à la barre',
  Plank: 'Gainage planche',
  Mountain_Climbers: 'Mountain climbers',
};
