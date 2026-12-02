import type { Exercise } from './catalog';

/**
 * Variantes au poids du corps absentes de free-exercise-db (vérifié le
 * 2026-12-02), nécessaires aux échelles de progression (progressionLadders.ts
 * dans @supotsu/shared). Fichier séparé pour la même raison que
 * hyroxSupplement.ts : exercises.data.json reste un miroir de la source amont.
 * Les mêmes ids sont insérés en base par
 * supabase/manual/2026-12-02-calisthenics-exercises.sql.
 */
export const CALISTHENICS_SUPPLEMENT: Exercise[] = [
  {
    id: 'Archer_Push-Up',
    name: 'Archer Push-Up',
    primary: 'chest',
    secondary: ['triceps', 'shoulders'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Avancé',
    mechanic: 'compound',
    instructions: [
      'Position de pompe, mains bien plus écartées que les épaules.',
      'Descends en transférant le poids sur un bras qui se plie, l’autre reste tendu sur le côté.',
      'Remonte en poussant sur le bras plié, puis alterne de côté à la répétition suivante.',
    ],
    image: null,
  },
  {
    id: 'One-Arm_Push-Up',
    name: 'One-Arm Push-Up',
    primary: 'chest',
    secondary: ['triceps', 'shoulders', 'core'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Avancé',
    mechanic: 'compound',
    instructions: [
      'Position de pompe sur une seule main, pieds plus écartés que les hanches pour l’équilibre.',
      'Gaine le corps et descends la poitrine vers le sol sans laisser les hanches tourner.',
      'Remonte en poussant sur la main. Change de bras à la série suivante.',
    ],
    image: null,
  },
  {
    id: 'Pike_Push-Up',
    name: 'Pike Push-Up',
    primary: 'shoulders',
    secondary: ['triceps'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Intermédiaire',
    mechanic: 'compound',
    instructions: [
      'Position en V inversé : mains et pieds au sol, hanches hautes, bras tendus.',
      'Plie les bras pour amener le sommet de la tête vers le sol, entre les mains.',
      'Repousse jusqu’à bras tendus. Pieds sur une marche ou une chaise pour durcir.',
    ],
    image: null,
  },
  {
    id: 'Bulgarian_Split_Squat',
    name: 'Bulgarian Split Squat',
    primary: 'quads',
    secondary: ['glutes', 'hamstrings'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Intermédiaire',
    mechanic: 'compound',
    instructions: [
      'Dos à un banc ou une chaise, pose le dessus du pied arrière dessus.',
      'Descends en pliant la jambe avant jusqu’à ce que la cuisse soit parallèle au sol, buste droit.',
      'Remonte en poussant sur le talon avant. Fais toutes les répétitions puis change de jambe.',
    ],
    image: null,
  },
  {
    id: 'Pistol_Squat',
    name: 'Pistol Squat',
    primary: 'quads',
    secondary: ['glutes', 'core'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Avancé',
    mechanic: 'compound',
    instructions: [
      'Debout sur une jambe, l’autre tendue devant toi, bras vers l’avant pour l’équilibre.',
      'Descends en squat complet sur la jambe d’appui, talon au sol, jambe libre décollée.',
      'Remonte sans poser l’autre pied. Tiens un support au début si besoin.',
    ],
    image: null,
  },
  {
    id: 'Negative_Pull-Up',
    name: 'Negative Pull-Up',
    primary: 'back',
    secondary: ['biceps'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Débutant',
    mechanic: 'compound',
    instructions: [
      'Monte en haut de la barre en t’aidant d’une chaise ou d’un saut, menton au-dessus de la barre.',
      'Descends le plus lentement possible (3 à 5 s) jusqu’à bras tendus.',
      'Repose les pieds et remonte en haut pour la répétition suivante.',
    ],
    image: null,
  },
  {
    id: 'Archer_Pull-Up',
    name: 'Archer Pull-Up',
    primary: 'back',
    secondary: ['biceps'],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Avancé',
    mechanic: 'compound',
    instructions: [
      'Suspends-toi à la barre, prise très large en pronation.',
      'Tire en te rapprochant d’une main ; le bras opposé reste presque tendu le long de la barre.',
      'Redescends sous contrôle et alterne de côté à la répétition suivante.',
    ],
    image: null,
  },
  {
    id: 'Hanging_Knee_Raise',
    name: 'Hanging Knee Raise',
    primary: 'core',
    secondary: [],
    category: 'force',
    equipment: 'Poids du corps',
    level: 'Débutant',
    mechanic: 'isolation',
    instructions: [
      'Suspends-toi à une barre, bras tendus, sans te balancer.',
      'Monte les genoux vers la poitrine en enroulant le bassin.',
      'Redescends lentement les jambes jusqu’à l’extension complète.',
    ],
    image: null,
  },
];
