'use strict';

/* ============================================================
   Acier — beta v0.1
   Carnet d'entraînement (salle & street workout) + nutrition.
   Offline-first : tout est stocké sur l'appareil (safeStore).
   ============================================================ */

/* ---------- safeStore : localStorage ou repli mémoire ---------- */
const safeStore = (() => {
  const mem = {};
  let usable = false;
  try {
    const k = '__acier_t';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    usable = true;
  } catch (e) { usable = false; }
  if (usable) return window.localStorage;
  return {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; },
    clear: () => { for (const k in mem) delete mem[k]; }
  };
})();

/* ---------- Icônes SVG (trait 2px, currentColor) ---------- */
function svg(paths, vb) {
  vb = vb || '0 0 24 24';
  return '<svg viewBox="' + vb + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}
const I = {
  home: svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
  activity: svg('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  flame: svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'),
  apple: svg('<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>'),
  user: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  back: svg('<path d="m15 18-6-6 6-6"/>'),
  x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  timer: svg('<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>'),
  trash: svg('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
  edit: svg('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
  moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
  target: svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
  play: svg('<polygon points="6 3 20 12 6 21 6 3"/>'),
  dumbbell: svg('<path d="M6.5 6.5 17.5 17.5"/><path d="M21 21l-1.5-1.5"/><path d="M3 3l1.5 1.5"/><path d="M20.5 14.5v-5h-2v5z"/><path d="M3.5 9.5v5h2v-5z"/><path d="M7.5 20.5v-2h-5v2z"/><path d="M7.5 3.5v2h-5v-2z"/><path d="M16.5 20.5v-2h5v2z"/><path d="M16.5 3.5v2h5v-2z"/>'),
  droplet: svg('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C5 11.1 4 13 4 15a7 7 0 0 0 7 7z"/>'),
  weight: svg('<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>')
};

/* ---------- Données : exercices ---------- */
const EXERCISES = window.EXERCISES680 || [
  // repli : ancienne liste de 47 (utilisée seulement si data/exercises680.js est absent)
  { id: 'dev-couche', name: 'Développé couché', cat: 'Pectoraux', eq: 'Barre', desc: 'Allongé sur le banc, descends la barre jusqu\u2019à la poitrine puis pousse.' },
  { id: 'dev-incline', name: 'Développé incliné haltères', cat: 'Pectoraux', eq: 'Haltères', desc: 'Banc incliné à 30°, pousse les haltères au-dessus de la poitrine.' },
  { id: 'pompes', name: 'Pompes', cat: 'Pectoraux', eq: 'Poids du corps', desc: 'Corps gainé, descends la poitrine au sol puis remonte.' },
  { id: 'ecarte', name: 'Écarté couché haltères', cat: 'Pectoraux', eq: 'Haltères', desc: 'Bras légèrement fléchis, ouvre puis referme au-dessus de la poitrine.' },
  { id: 'dips-poitrine', name: 'Dips (poitrine)', cat: 'Pectoraux', eq: 'Poids du corps', desc: 'Torse penché vers l\u2019avant pour cibler les pectoraux.' },
  { id: 'tractions', name: 'Tractions', cat: 'Dos', eq: 'Poids du corps', desc: 'Paumes vers l\u2019avant, tire le menton au-dessus de la barre.' },
  { id: 'row-barre', name: 'Rowing barre', cat: 'Dos', eq: 'Barre', desc: 'Buste penché, tire la barre vers le nombril.' },
  { id: 'row-haltere', name: 'Rowing haltère', cat: 'Dos', eq: 'Haltères', desc: 'Un genou sur banc, tire l\u2019haltère vers la hanche.' },
  { id: 'tirage-vertical', name: 'Tirage vertical', cat: 'Dos', eq: 'Câble', desc: 'Tire la barre de la poulie haute vers le haut du torse.' },
  { id: 'sdt', name: 'Soulevé de terre', cat: 'Dos', eq: 'Barre', desc: 'Dos droit, soulève la barre du sol en poussant sur les jambes.' },
  { id: 'traction-supination', name: 'Tractions supination', cat: 'Dos', eq: 'Poids du corps', desc: 'Paumes vers toi, cible davantage les biceps.' },
  { id: 'dev-militaire', name: 'Développé militaire', cat: 'Épaules', eq: 'Barre', desc: 'Debout, pousse la barre au-dessus de la tête.' },
  { id: 'elev-laterales', name: 'Élévations latérales', cat: 'Épaules', eq: 'Haltères', desc: 'Monte les haltères sur les côtés jusqu\u2019à l\u2019horizontale.' },
  { id: 'elev-frontales', name: 'Élévations frontales', cat: 'Épaules', eq: 'Haltères', desc: 'Monte les haltères devant toi à hauteur d\u2019épaules.' },
  { id: 'oiseau', name: 'Oiseau (deltoïde postérieur)', cat: 'Épaules', eq: 'Haltères', desc: 'Buste penché, écarte les haltères vers l\u2019arrière.' },
  { id: 'dev-arnold', name: 'Développé Arnold', cat: 'Épaules', eq: 'Haltères', desc: 'Rotation des haltères en poussant au-dessus de la tête.' },
  { id: 'curl-barre', name: 'Curl barre', cat: 'Biceps', eq: 'Barre', desc: 'Fléchis les coudes en montant la barre.' },
  { id: 'curl-halteres', name: 'Curl haltères', cat: 'Biceps', eq: 'Haltères', desc: 'Curl alterné ou simultané, paumes vers le haut.' },
  { id: 'curl-marteau', name: 'Curl marteau', cat: 'Biceps', eq: 'Haltères', desc: 'Paumes face à face, cible le brachial.' },
  { id: 'ext-nuque', name: 'Extension nuque', cat: 'Triceps', eq: 'Haltères', desc: 'Haltère derrière la tête, étends les coudes vers le haut.' },
  { id: 'dips-triceps', name: 'Dips (triceps)', cat: 'Triceps', eq: 'Poids du corps', desc: 'Torse droit, descends en gardant les coudes serrés.' },
  { id: 'ext-poulie', name: 'Extension à la poulie', cat: 'Triceps', eq: 'Câble', desc: 'Pousse la corde vers le bas en étendant les bras.' },
  { id: 'pompes-serre', name: 'Pompes serrées', cat: 'Triceps', eq: 'Poids du corps', desc: 'Mains rapprochées, coudes le long du corps.' },
  { id: 'barre-front', name: 'Barre au front', cat: 'Triceps', eq: 'Barre', desc: 'Allongé, abaisse la barre vers le front puis étends.' },
  { id: 'squat', name: 'Squat', cat: 'Jambes', eq: 'Barre', desc: 'Descends les hanches sous le parallèle, dos droit.' },
  { id: 'presse', name: 'Presse à cuisses', cat: 'Jambes', eq: 'Machine', desc: 'Pousse la plateforme sans verrouiller les genoux.' },
  { id: 'fentes', name: 'Fentes', cat: 'Jambes', eq: 'Poids du corps', desc: 'Grand pas en avant, descends le genou arrière au sol.' },
  { id: 'sdt-roumain', name: 'Soulevé de terre roumain', cat: 'Jambes', eq: 'Barre', desc: 'Jambes semi-tendues, bascule le buste en gardant le dos droit.' },
  { id: 'mollets', name: 'Extension mollets', cat: 'Jambes', eq: 'Poids du corps', desc: 'Monte sur la pointe des pieds, amplitude complète.' },
  { id: 'hip-thrust', name: 'Hip thrust', cat: 'Jambes', eq: 'Barre', desc: 'Épaules sur banc, monte les hanches en contractant les fessiers.' },
  { id: 'crunch', name: 'Crunch', cat: 'Abdos', eq: 'Poids du corps', desc: 'Enroule le buste en contractant les abdominaux.' },
  { id: 'planche', name: 'Planche (gainage)', cat: 'Abdos', eq: 'Poids du corps', desc: 'Corps aligné, tiens la position en contractant le gainage.' },
  { id: 'releve-jambes', name: 'Relevé de jambes', cat: 'Abdos', eq: 'Poids du corps', desc: 'Allongé, monte les jambes tendues vers le haut.' },
  { id: 'releve-genoux', name: 'Relevé de genoux suspendu', cat: 'Abdos', eq: 'Poids du corps', desc: 'Suspendu à la barre, monte les genoux vers la poitrine.' },
  { id: 'russian-twist', name: 'Russian twist', cat: 'Abdos', eq: 'Poids du corps', desc: 'Assis, pivote le buste de gauche à droite.' },
  { id: 'muscle-up', name: 'Muscle-up', cat: 'Street workout', eq: 'Poids du corps', desc: 'Traction explosive suivie d\u2019un passage au-dessus de la barre.' },
  { id: 'squat-saute', name: 'Squat sauté', cat: 'Street workout', eq: 'Poids du corps', desc: 'Squat puis saut vertical explosif.' },
  { id: 'burpees', name: 'Burpees', cat: 'Street workout', eq: 'Poids du corps', desc: 'Pompe puis saut, enchaînement complet.' },
  { id: 'front-lever', name: 'Front lever (progression)', cat: 'Street workout', eq: 'Poids du corps', desc: 'Corps horizontal suspendu à la barre, jambes tendues.' },
  { id: 'planche-cali', name: 'Planche calisthénie', cat: 'Street workout', eq: 'Poids du corps', desc: 'Corps horizontal en appui sur les mains (progression).' },
  { id: 'l-sit', name: 'L-sit', cat: 'Street workout', eq: 'Poids du corps', desc: 'Jambes tendues à l\u2019horizontale en appui sur les mains.' },
  { id: 'tractions-australiennes', name: 'Tractions australiennes', cat: 'Street workout', eq: 'Poids du corps', desc: 'Corps incliné sous une barre basse, tire la poitrine vers la barre.' },
  { id: 'course', name: 'Course à pied', cat: 'Cardio', eq: 'Cardio', desc: 'Course continue ou fractionnée selon ton objectif.' },
  { id: 'corde-sauter', name: 'Corde à sauter', cat: 'Cardio', eq: 'Cardio', desc: 'Sauts réguliers, idéal en échauffement ou cardio.' },
  { id: 'velo', name: 'Vélo', cat: 'Cardio', eq: 'Cardio', desc: 'Vélo d\u2019appartement ou en extérieur.' },
  { id: 'rameur', name: 'Rameur', cat: 'Cardio', eq: 'Cardio', desc: 'Tirage complet, pousse sur les jambes puis tire les bras.' },
  { id: 'marche', name: 'Marche rapide', cat: 'Cardio', eq: 'Cardio', desc: 'Marche soutenue, accessible à tous.' }
];

/* ---------- Animations d'exercices (OwnGym, CC BY 4.0) ---------- */
const GIF_ID = {
  'dev-couche': 'EIeI8Vf', 'dev-incline': 'ns0SIbU', 'pompes': 'I4hDWkc',
  'ecarte': 'yz9nUhF', 'dips-poitrine': '9WTm7dq', 'tractions': 'lBDjFxJ', 'row-barre': 'eZyBC3j',
  'row-haltere': 'one-arm-dumbbell-row', 'tirage-vertical': 'wide-grip-lat-pulldown', 'sdt': 'ila4NZS',
  'traction-supination': 'T2mxWqc', 'dev-militaire': 'Kyd9Rz5', 'elev-laterales': 'DsgkuIt',
  'elev-frontales': '3eGE2JC', 'oiseau': 'aqvSOQE', 'dev-arnold': 'Xy4jlWA',
  'curl-barre': '25GPyDY', 'curl-halteres': 'seated-dumbbell-curl', 'curl-marteau': 'slDvUAU',
  'ext-nuque': 'PdmaD0N', 'dips-triceps': 'X6C6i5Y', 'ext-poulie': 'v-bar-pushdown',
  'pompes-serre': 'x6KpKpq', 'barre-front': 'iZop9xO', 'squat': 'qXTaZnJ',
  'presse': '7zdxRTl', 'fentes': 'barbell-lunge', 'sdt-roumain': 'wQ2c4XD',
  'mollets': 'bJYHBIN', 'hip-thrust': 'hip-thrust', 'crunch': 'TFqbd8t', 'planche': 'plank-hold',
  'releve-jambes': 'lying-leg-raise', 'releve-genoux': 'uWpxD4v', 'russian-twist': 'XVDdcoj',
  'muscle-up': 'rNGemus', 'squat-saute': 'wfotm7S', 'burpees': 'burpee', 'front-lever': 'og-tuck-front-lever',
  'planche-cali': 'pseudo-planche-push-up', 'l-sit': 'l-sit-hold', 'tractions-australiennes': 'rNG7row',
  'course': 'outdoor-run', 'corde-sauter': 'jump-rope', 'velo': 'outdoor-cycling', 'rameur': 'rowing', 'marche': 'outdoor-walk'
};
function exImg(id, alt) {
  return '';
}

/* ---------- Données : routines ---------- */
const ROUTINES = [
  {
    id: 'fullbody', name: 'Full Body débutant',
    desc: 'Tout le corps, 3 fois par semaine.',
    exercises: [
      { id: 'barbell-squat', sets: 3, reps: 10 }, { id: 'push-up', sets: 3, reps: 12 },
      { id: 'dumbbell-single-arm-row', sets: 3, reps: 10 }, { id: 'front-plank-on-elbows', sets: 3, reps: 30 },
      { id: 'forward-lunge', sets: 3, reps: 10 }, { id: 'dumbbell-curl', sets: 3, reps: 12 }
    ]
  },
  {
    id: 'push', name: 'Push (pectoraux, épaules, triceps)',
    desc: 'Séance de poussée.',
    exercises: [
      { id: 'barbell-bench-press', sets: 4, reps: 8 }, { id: 'barbell-overhead-press', sets: 3, reps: 8 },
      { id: 'parallel-bar-dips', sets: 3, reps: 10 }, { id: 'dumbbell-lateral-raise', sets: 3, reps: 12 },
      { id: 'cable-bar-pushdown', sets: 3, reps: 12 }
    ]
  },
  {
    id: 'pull', name: 'Pull (dos, biceps)',
    desc: 'Séance de tirage.',
    exercises: [
      { id: 'pull-ups', sets: 4, reps: 8 }, { id: 'barbell-bent-over-row', sets: 3, reps: 8 },
      { id: 'lat-pulldown', sets: 3, reps: 10 }, { id: 'barbell-curl', sets: 3, reps: 10 },
      { id: 'dumbbell-hammer-curl', sets: 3, reps: 10 }
    ]
  },
  {
    id: 'legs', name: 'Legs (jambes)',
    desc: 'Séance du bas du corps.',
    exercises: [
      { id: 'barbell-squat', sets: 4, reps: 8 }, { id: 'barbell-romanian-deadlift', sets: 3, reps: 10 },
      { id: 'machine-leg-press', sets: 3, reps: 12 }, { id: 'standing-calf-raise-machine', sets: 4, reps: 15 },
      { id: 'barbell-hip-thrust', sets: 3, reps: 12 }
    ]
  },
  {
    id: 'street', name: 'Street Workout',
    desc: 'Poids du corps, en extérieur.',
    exercises: [
      { id: 'pull-ups', sets: 4, reps: 8 }, { id: 'parallel-bar-dips', sets: 4, reps: 10 },
      { id: 'push-up', sets: 3, reps: 15 }, { id: 'jump-squats', sets: 3, reps: 15 },
      { id: 'front-plank-on-elbows', sets: 3, reps: 40 }, { id: 'burpee', sets: 3, reps: 12 }
    ]
  },
  {
    id: 'haut', name: 'Haut du corps',
    desc: 'Pectoraux, dos, épaules, bras.',
    exercises: [
      { id: 'barbell-bench-press', sets: 3, reps: 10 }, { id: 'pull-ups', sets: 3, reps: 8 },
      { id: 'barbell-overhead-press', sets: 3, reps: 10 }, { id: 'barbell-bent-over-row', sets: 3, reps: 10 },
      { id: 'barbell-curl', sets: 3, reps: 12 }, { id: 'dumbbell-seated-overhead-tricep-extension', sets: 3, reps: 12 }
    ]
  }
];

/* ---------- Données : aliments (plats locaux = valeurs approximatives) ---------- */
const FOODS = [
  { id: 'thieb', name: 'Thiéboudienne (portion)', kcal: 700, p: 30, c: 90, f: 20, approx: true },
  { id: 'mafe', name: 'Mafé poulet (portion)', kcal: 650, p: 35, c: 40, f: 35, approx: true },
  { id: 'yassa', name: 'Yassa poulet (portion)', kcal: 600, p: 40, c: 45, f: 25, approx: true },
  { id: 'domoda', name: 'Domoda (portion)', kcal: 600, p: 30, c: 45, f: 30, approx: true },
  { id: 'thiakry', name: 'Thiakry (bol)', kcal: 300, p: 6, c: 55, f: 8, approx: true },
  { id: 'poisson-braise', name: 'Poisson braisé (150 g)', kcal: 250, p: 35, c: 2, f: 12, approx: true },
  { id: 'attaya', name: 'Attaya / thé sucré (verre)', kcal: 60, p: 0, c: 15, f: 0, approx: true },
  { id: 'fataya', name: 'Fataya / pastels (2)', kcal: 320, p: 8, c: 30, f: 18, approx: true },
  { id: 'niebe', name: 'Niébé (portion)', kcal: 250, p: 14, c: 40, f: 3, approx: true },
  { id: 'riz-cuit', name: 'Riz blanc cuit (200 g)', kcal: 260, p: 5, c: 56, f: 0.5, approx: false },
  { id: 'poulet-grille', name: 'Poulet grillé (150 g)', kcal: 250, p: 38, c: 0, f: 10, approx: false },
  { id: 'boeuf', name: 'Bœuf (150 g cuit)', kcal: 330, p: 38, c: 0, f: 18, approx: false },
  { id: 'mouton', name: 'Mouton (150 g cuit)', kcal: 350, p: 33, c: 0, f: 22, approx: false },
  { id: 'thon', name: 'Thon en boîte (100 g)', kcal: 130, p: 28, c: 0, f: 1, approx: false },
  { id: 'sardines', name: 'Sardines (100 g)', kcal: 200, p: 24, c: 0, f: 11, approx: false },
  { id: 'oeuf', name: 'Œuf (1)', kcal: 78, p: 6, c: 0.6, f: 5, approx: false },
  { id: 'lait', name: 'Lait entier (250 ml)', kcal: 150, p: 8, c: 12, f: 8, approx: false },
  { id: 'yaourt', name: 'Yaourt nature (125 g)', kcal: 80, p: 5, c: 6, f: 4, approx: false },
  { id: 'fromage', name: 'Fromage (30 g)', kcal: 110, p: 7, c: 0.5, f: 9, approx: false },
  { id: 'banane', name: 'Banane (1)', kcal: 105, p: 1.3, c: 27, f: 0.4, approx: false },
  { id: 'pomme', name: 'Pomme (1)', kcal: 95, p: 0.5, c: 25, f: 0.3, approx: false },
  { id: 'orange', name: 'Orange (1)', kcal: 62, p: 1.2, c: 15, f: 0.2, approx: false },
  { id: 'pain', name: 'Baguette (100 g)', kcal: 270, p: 9, c: 55, f: 1.5, approx: false },
  { id: 'pain-complet', name: 'Pain complet (100 g)', kcal: 250, p: 9, c: 45, f: 3, approx: false },
  { id: 'avoine', name: 'Flocons d\u2019avoine (50 g sec)', kcal: 185, p: 6, c: 33, f: 3, approx: false },
  { id: 'patate', name: 'Pomme de terre (200 g)', kcal: 180, p: 4, c: 40, f: 0.2, approx: false },
  { id: 'patate-douce', name: 'Patate douce (200 g)', kcal: 180, p: 3, c: 41, f: 0.3, approx: false },
  { id: 'pates', name: 'Pâtes cuites (200 g)', kcal: 320, p: 11, c: 62, f: 2, approx: false },
  { id: 'arachides', name: 'Arachides grillées (30 g)', kcal: 170, p: 7, c: 6, f: 14, approx: false },
  { id: 'beurre-cacahuete', name: 'Beurre de cacahuète (1 c. à soupe)', kcal: 95, p: 4, c: 3, f: 8, approx: false },
  { id: 'huile', name: 'Huile (1 c. à soupe)', kcal: 120, p: 0, c: 0, f: 14, approx: false },
  { id: 'avocat', name: 'Avocat (1/2)', kcal: 160, p: 2, c: 8, f: 15, approx: false },
  { id: 'brochette', name: 'Brochette de poulet (2)', kcal: 220, p: 30, c: 3, f: 10, approx: false },
  { id: 'jus', name: 'Jus de fruit (250 ml)', kcal: 110, p: 1, c: 26, f: 0, approx: false },
  { id: 'soda', name: 'Soda (33 cl)', kcal: 140, p: 0, c: 36, f: 0, approx: false },
  { id: 'proteine-shake', name: 'Shaker protéiné (1 dose)', kcal: 120, p: 24, c: 3, f: 1.5, approx: false }
];

const ACTIVITY = [
  { v: 1, label: 'Sédentaire', desc: 'Peu ou pas d\u2019exercice, travail de bureau' },
  { v: 2, label: 'Léger', desc: '1 à 3 séances par semaine' },
  { v: 3, label: 'Modéré', desc: '3 à 5 séances par semaine' },
  { v: 4, label: 'Intense', desc: '6 à 7 séances par semaine' },
  { v: 5, label: 'Athlète', desc: 'Entraînement quotidien ou métier physique' }
];

const GOALS = [
  { id: 'perte', label: 'Perte de poids', desc: 'Déficit calorique, protéines hautes', icon: 'flame' },
  { id: 'prise', label: 'Prise de masse', desc: 'Surplus calorique contrôlé', icon: 'dumbbell' },
  { id: 'seche', label: 'Sèche', desc: 'Perdre le gras en gardant le muscle', icon: 'target' },
  { id: 'maintien', label: 'Maintien', desc: 'Stabiliser poids et forme', icon: 'activity' }
];

/* ---------- État ---------- */
const KEY = 'acier_v1';
function defaultState() {
  return {
    profile: null,
    weightLog: [],
    workouts: [],
    foodLog: {},
    settings: { theme: 'light' },
    activeSession: null
  };
}
let state = load();
function load() {
  try {
    const raw = safeStore.getItem(KEY);
    if (raw) return Object.assign(defaultState(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return defaultState();
}
function save() { safeStore.setItem(KEY, JSON.stringify(state)); }

/* ---------- Aides ---------- */
const $ = id => document.getElementById(id);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function num(v) { const n = parseFloat(v); return isFinite(n) ? n : 0; }
function fmt(n, dec) {
  if (dec == null) dec = (Math.abs(n) % 1 !== 0) ? 1 : 0;
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: dec });
}
function dayKey(offset) {
  const d = new Date();
  d.setDate(d.getDate() + (offset || 0));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function fmtDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return DAYS[dt.getDay()] + ' ' + d + ' ' + MONTHS[m - 1];
}
function nowStamp() { return Date.now(); }
function exById(id) { return EXERCISES.find(e => e.id === id); }

/* ---------- Moteur de nutrition ---------- */
function computeNutrition(p) {
  let bmr;
  if (p.sex === 'homme') bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + 5;
  else bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age - 161;
  const mult = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 }[p.activity] || 1.4;
  const tdee = bmr * mult;
  let target, proteinPerKg;
  switch (p.goal) {
    case 'perte': target = tdee * 0.80; proteinPerKg = 2.0; break;
    case 'prise': target = tdee * 1.15; proteinPerKg = 1.7; break;
    case 'seche': target = tdee * 0.85; proteinPerKg = 2.2; break;
    default: target = tdee; proteinPerKg = 1.6;
  }
  const protein = Math.round(proteinPerKg * p.weight);
  const fat = Math.round((target * 0.25) / 9);
  const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
  const water = Math.round(p.weight * 0.035 * 10) / 10;
  let days = null;
  const pace = num(p.pace);
  if ((p.goal === 'perte' || p.goal === 'seche') && num(p.targetWeight) > 0 && p.weight > num(p.targetWeight)) {
    days = Math.round((p.weight - num(p.targetWeight)) / (pace || 0.5) * 7);
  } else if (p.goal === 'prise' && num(p.targetWeight) > 0 && num(p.targetWeight) > p.weight) {
    days = Math.round((num(p.targetWeight) - p.weight) / (pace || 0.25) * 7);
  }
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target: Math.round(target), protein, carbs, fat, water, days };
}
function goalLabel(id) { const g = GOALS.find(g => g.id === id); return g ? g.label : ''; }

/* ---------- Journal nutrition ---------- */
function foodForDay(key) { return state.foodLog[key] || []; }
function dayTotals(key) {
  return foodForDay(key).reduce((a, f) => {
    a.kcal += num(f.kcal); a.p += num(f.p); a.c += num(f.c); a.f += num(f.f);
    return a;
  }, { kcal: 0, p: 0, c: 0, f: 0 });
}

/* ---------- Router ---------- */
let tab = 'today';
let dayOffset = 0;
let editingProfile = false;
let searchQuery = '';
let libraryFromSession = false;
let equipFilter = new Set();
const EQUIPMENTS = ['Poids du corps', 'Haltères', 'Barre', 'Câble', 'Machine', 'Suspension', 'Cardio', 'Kettlebell', 'Élastique', 'Assiette'];
let detailExId = null;
let exDetailTab = 'about';
let T3D = null;
let t3dPlayer = null;
let t3dSex = 'male';

function applyTheme() { document.documentElement.setAttribute('data-theme', state.settings.theme); }

function navigate(t) { tab = t; render(); }

function render() {
  applyTheme();
  if (!state.profile) { renderOnboardingScreen(); return; }
  if (detailExId) { renderExerciseDetail(); return; }
  renderTopbar();
  const s = $('screen');
  if (tab === 'today') s.innerHTML = renderToday();
  else if (tab === 'workout') s.innerHTML = state.activeSession ? renderSession() : renderWorkout();
  else if (tab === 'nutrition') s.innerHTML = renderNutrition();
  else if (tab === 'profile') s.innerHTML = renderProfile();
  renderBottomNav();
  window.scrollTo(0, 0);
}

function renderTopbar() {
  const t = $('topbar');
  const isSession = (tab === 'workout' && state.activeSession);
  if (isSession) {
    t.innerHTML = '<button class="iconbtn" onclick="cancelSessionConfirm()">' + I.back + '</button>' +
      '<div class="title">' + esc(state.activeSession.name) + '</div>' +
      '<div class="spacer"></div>' +
      '<button class="iconbtn" onclick="finishSessionConfirm()">' + I.check + '</button>';
    return;
  }
  const titles = { today: 'Aujourd\u2019hui', workout: 'Entraînement', nutrition: 'Nutrition', profile: 'Profil' };
  t.innerHTML = '<div class="brand"><span class="dot"></span>Acier</div>' +
    '<div class="spacer"></div>' +
    '<span class="muted small" style="margin-right:4px">' + titles[tab] + '</span>' +
    '<button class="iconbtn" onclick="toggleTheme()" title="Thème">' + (state.settings.theme === 'light' ? I.moon : I.sun) + '</button>';
}

function renderBottomNav() {
  const n = $('bottomnav');
  if (tab === 'workout' && state.activeSession) { n.innerHTML = ''; return; }
  const items = [
    { id: 'today', label: 'Aujourd\u2019hui', icon: I.home },
    { id: 'workout', label: 'Séance', icon: I.dumbbell },
    { id: 'nutrition', label: 'Nutrition', icon: I.apple },
    { id: 'profile', label: 'Profil', icon: I.user }
  ];
  n.innerHTML = items.map(it =>
    '<button class="' + (tab === it.id ? 'active' : '') + '" onclick="navigate(\'' + it.id + '\')">' + it.icon + '<span>' + it.label + '</span></button>'
  ).join('');
}

/* ---------- Écran : Aujourd'hui ---------- */
function renderToday() {
  const p = state.profile;
  const n = computeNutrition(p);
  const t = dayTotals(dayKey(0));
  const pct = Math.min(1, t.kcal / n.target);
  const remaining = n.target - t.kcal;
  const lastWorkout = state.workouts[0];
  const streak = computeStreak();

  const ring = (() => {
    const size = 128, stroke = 12, r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const off = c * (1 - pct);
    return '<div class="ring-box">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" stroke="var(--border)" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" stroke="var(--accent)" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 ' + (size / 2) + ' ' + (size / 2) + ')"/>' +
      '</svg>' +
      '<div class="ring-center"><div class="kcal">' + fmt(t.kcal) + '<span> / ' + fmt(n.target) + '</span></div>' +
      '<div class="label">kcal</div></div></div>';
  })();

  const macroRow = (label, color, cur, tgt, unit) =>
    '<div class="macro-row"><div class="macro-head"><div class="left"><span class="macro-dot" style="background:' + color + '"></span>' + label + '</div>' +
    '<div class="right">' + fmt(cur) + ' / ' + fmt(tgt) + ' ' + unit + '</div></div>' +
    '<div class="bar"><i style="width:' + Math.min(100, tgt ? cur / tgt * 100 : 0) + '%;background:' + color + '"></i></div></div>';

  return '' +
    '<div class="card"><div class="ring-wrap">' + ring +
    '<div style="flex:1"><div class="small muted">' + (remaining >= 0 ? 'Il te reste' : 'Dépassement de') + '</div>' +
    '<div style="font-size:26px;font-weight:800;line-height:1.1">' + fmt(Math.abs(remaining)) + ' kcal</div>' +
    '<div class="small muted">aujourd\u2019hui · objectif ' + goalLabel(p.goal) + '</div>' +
    '<div class="mt12"><button class="btn small ghost" onclick="navigate(\'nutrition\')">Journal nutrition</button></div></div></div>' +
    macroRow('Protéines', 'var(--macro-protein)', t.p, n.protein, 'g') +
    macroRow('Glucides', 'var(--macro-carbs)', t.c, n.carbs, 'g') +
    macroRow('Lipides', 'var(--macro-fat)', t.f, n.fat, 'g') +
    '<div class="mt12 row small muted" style="justify-content:space-between"><span>' + I.droplet + ' Eau : ' + fmt(n.water) + ' L</span><span>' + I.weight + ' ' + fmt(p.weight) + ' kg</span></div>' +
    '</div>' +

    '<div class="section-title">Entraînement</div>' +
    '<div class="card">' +
    (lastWorkout
      ? '<div class="list-item" style="padding:0 0 12px"><div class="li-main"><div class="li-title">Dernière séance</div><div class="li-sub">' + esc(lastWorkout.name) + ' · ' + fmt(lastWorkout.volume) + ' kg · ' + lastWorkout.date + '</div></div></div>'
      : '<div class="small muted" style="padding-bottom:12px">Aucune séance pour l\u2019instant.</div>') +
    '<button class="btn" onclick="navigate(\'workout\')">' + I.dumbbell + ' Démarrer une séance</button>' +
    '</div>' +

    '<div class="section-title">Régularité</div>' +
    '<div class="card stat-grid">' +
    '<div class="stat"><div class="stat-val">' + streak + '</div><div class="stat-label">jours d\u2019affilée</div></div>' +
    '<div class="stat"><div class="stat-val">' + state.workouts.length + '</div><div class="stat-label">séances au total</div></div>' +
    '</div>';
}

function computeStreak() {
  const dates = [...new Set(state.workouts.map(w => w.date.split(' ')[0]))].sort();
  if (!dates.length) return 0;
  let streak = 0;
  const today = dayKey(0);
  let cursor = dates[dates.length - 1];
  if (cursor !== today && cursor !== dayKey(-1)) return 0;
  let off = (cursor === today) ? 0 : -1;
  const set = new Set(dates);
  for (;;) {
    if (set.has(dayKey(off))) { streak++; off--; }
    else break;
  }
  return streak;
}

/* ---------- Écran : Nutrition ---------- */
function renderNutrition() {
  const p = state.profile;
  const n = computeNutrition(p);
  const key = dayKey(dayOffset);
  const items = foodForDay(key);
  const t = dayTotals(key);

  const rows = items.map((f, i) =>
    '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(f.name) + (f.approx ? ' <span class="chip">approx.</span>' : '') + '</div>' +
    '<div class="li-sub">P ' + fmt(f.p) + ' g · G ' + fmt(f.c) + ' g · L ' + fmt(f.f) + ' g</div></div>' +
    '<div class="li-badge">' + fmt(f.kcal) + ' kcal</div>' +
    '<button class="iconbtn" onclick="removeFood(' + dayOffset + ',' + i + ')">' + I.trash + '</button></div>'
  ).join('');

  return '' +
    '<div class="card">' +
    '<div class="row"><button class="iconbtn" onclick="shiftDay(-1)">' + I.back + '</button>' +
    '<div class="grow" style="text-align:center;font-weight:700">' + (dayOffset === 0 ? 'Aujourd\u2019hui' : fmtDate(key)) + '</div>' +
    '<button class="iconbtn" onclick="shiftDay(1)">' + svg('<path d="m9 18 6-6-6-6"/>') + '</button></div>' +
    '<div class="stat-grid mt12">' +
    '<div class="stat"><div class="stat-val">' + fmt(t.kcal) + ' <span class="small muted">/ ' + fmt(n.target) + '</span></div><div class="stat-label">calories</div></div>' +
    '<div class="stat"><div class="stat-val">' + fmt(Math.max(0, n.target - t.kcal)) + '</div><div class="stat-label">kcal restantes</div></div>' +
    '</div>' +
    '<div class="mt12">' + macroBar('Protéines', 'var(--macro-protein)', t.p, n.protein, 'g') + '</div>' +
    macroBar('Glucides', 'var(--macro-carbs)', t.c, n.carbs, 'g') +
    macroBar('Lipides', 'var(--macro-fat)', t.f, n.fat, 'g') +
    '</div>' +

    '<div class="section-title">Objectif</div>' +
    '<div class="card small">' +
    '<div class="row" style="justify-content:space-between"><span class="muted">Métabolisme de base</span><b>' + fmt(n.bmr) + ' kcal</b></div>' +
    '<div class="row mt8" style="justify-content:space-between"><span class="muted">Dépense quotidienne</span><b>' + fmt(n.tdee) + ' kcal</b></div>' +
    '<div class="row mt8" style="justify-content:space-between"><span class="muted">Objectif ' + goalLabel(p.goal).toLowerCase() + '</span><b>' + fmt(n.target) + ' kcal</b></div>' +
    (n.days ? '<div class="row mt8" style="justify-content:space-between"><span class="muted">Projection objectif de poids</span><b>~ ' + fmt(n.days) + ' jours</b></div>' : '') +
    '</div>' +

    '<div class="section-title">Journal (' + items.length + ')</div>' +
    '<div class="card">' + (rows || '<div class="empty">' + I.apple + '<div>Aucun aliment ce jour.</div></div>') +
    '<div class="mt12"><button class="btn" onclick="openAddFood()">' + I.plus + ' Ajouter un aliment</button></div>' +
    '</div>' +
    '<div class="disclaimer">Les valeurs des plats locaux (thiéboudienne, mafé, yassa…) sont des estimations moyennes, à ajuster selon la recette. Ce suivi est indicatif, pas un avis médical.</div>';
}

function macroBar(label, color, cur, tgt, unit) {
  return '<div class="macro-row"><div class="macro-head"><div class="left"><span class="macro-dot" style="background:' + color + '"></span>' + label + '</div>' +
    '<div class="right">' + fmt(cur) + ' / ' + fmt(tgt) + ' ' + unit + '</div></div>' +
    '<div class="bar"><i style="width:' + Math.min(100, tgt ? cur / tgt * 100 : 0) + '%;background:' + color + '"></i></div></div>';
}

function shiftDay(d) { dayOffset = Math.min(0, dayOffset + d); render(); }

function removeFood(off, i) {
  const key = dayKey(off);
  state.foodLog[key].splice(i, 1);
  if (!state.foodLog[key].length) delete state.foodLog[key];
  save(); render();
}

/* ---------- Modal : ajouter un aliment ---------- */
function openAddFood() {
  searchQuery = '';
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Ajouter un aliment</div><button class="iconbtn" onclick="closeModal()">' + I.x + '</button></div>' +
    '<div class="searchbar">' + I.search + '<input id="food-search" placeholder="Rechercher…" oninput="foodSearch(this.value)" value=""></div>' +
    '<div id="food-results"></div>' +
    '<div class="mt16"><button class="btn secondary" onclick="openCustomFood()">' + I.plus + ' Aliment personnalisé</button></div>'
  );
  foodSearch('');
}
function foodSearch(q) {
  searchQuery = (q || '').toLowerCase().trim();
  const list = FOODS.filter(f => !searchQuery || f.name.toLowerCase().includes(searchQuery) || f.id.includes(searchQuery));
  $('food-results').innerHTML = list.map(f =>
    '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(f.name) + (f.approx ? ' <span class="chip">approx.</span>' : '') + '</div>' +
    '<div class="li-sub">P ' + fmt(f.p) + ' · G ' + fmt(f.c) + ' · L ' + fmt(f.f) + ' g</div></div>' +
    '<div class="li-badge">' + fmt(f.kcal) + ' kcal</div>' +
    '<button class="btn small ghost" onclick="addFood(\'' + f.id + '\')">' + I.plus + '</button></div>'
  ).join('') || '<div class="empty">Aucun résultat.</div>';
}
function addFood(id) {
  const f = FOODS.find(x => x.id === id);
  if (!f) return;
  const key = dayKey(dayOffset);
  if (!state.foodLog[key]) state.foodLog[key] = [];
  state.foodLog[key].push({ name: f.name, kcal: f.kcal, p: f.p, c: f.c, f: f.f, approx: f.approx });
  save(); closeModal(); render();
}
function openCustomFood() {
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Aliment personnalisé</div><button class="iconbtn" onclick="openAddFood()">' + I.back + '</button></div>' +
    '<div class="field-group"><label class="field">Nom</label><input type="text" id="cf-name" placeholder="Ex. : soupe de poisson"></div>' +
    '<div class="row"><div class="field-group grow"><label class="field">Calories (kcal)</label><input type="number" id="cf-kcal" inputmode="decimal" placeholder="0"></div></div>' +
    '<div class="row"><div class="field-group grow"><label class="field">Protéines (g)</label><input type="number" id="cf-p" inputmode="decimal" placeholder="0"></div>' +
    '<div class="field-group grow"><label class="field">Glucides (g)</label><input type="number" id="cf-c" inputmode="decimal" placeholder="0"></div>' +
    '<div class="field-group grow"><label class="field">Lipides (g)</label><input type="number" id="cf-f" inputmode="decimal" placeholder="0"></div></div>' +
    '<button class="btn mt12" onclick="saveCustomFood()">Ajouter</button>'
  );
}
function saveCustomFood() {
  const name = $('cf-name').value.trim();
  if (!name) return;
  const key = dayKey(dayOffset);
  if (!state.foodLog[key]) state.foodLog[key] = [];
  state.foodLog[key].push({ name: name, kcal: num($('cf-kcal').value), p: num($('cf-p').value), c: num($('cf-c').value), f: num($('cf-f').value), approx: false });
  save(); closeModal(); render();
}

/* ---------- Écran : Entraînement ---------- */
function renderWorkout() {
  const routines = ROUTINES.map(r =>
    '<div class="list-item" style="cursor:pointer" onclick="startRoutine(\'' + r.id + '\')">' +
    '<div class="li-main"><div class="li-title">' + esc(r.name) + '</div><div class="li-sub">' + esc(r.desc) + ' · ' + r.exercises.length + ' exercices</div></div>' +
    '<button class="btn small ghost">' + I.play + '</button></div>'
  ).join('');

  const history = state.workouts.slice(0, 10).map((w, i) =>
    '<div class="list-item"><div class="li-main"><div class="li-title">' + esc(w.name) + '</div>' +
    '<div class="li-sub">' + w.date + ' · ' + fmt(w.volume) + ' kg · ' + w.exercises.length + ' exercices</div></div>' +
    '<button class="iconbtn" onclick="deleteWorkout(' + i + ')">' + I.trash + '</button></div>'
  ).join('');

  return '' +
    '<button class="btn" onclick="startFreeSession()">' + I.dumbbell + ' Séance libre</button>' +
    '<div class="section-title">Routines</div>' +
    '<div class="card">' + routines + '</div>' +
    '<div class="section-title">Bibliothèque d\u2019exercices</div>' +
    '<div class="card" style="padding:12px"><button class="btn secondary" onclick="openLibrary()">' + I.search + ' Parcourir les exercices</button></div>' +
    '<div class="section-title">Historique (' + state.workouts.length + ')</div>' +
    '<div class="card">' + (history || '<div class="empty">' + I.dumbbell + '<div>Aucune séance enregistrée.</div></div>') + '</div>';
}

function startRoutine(id) {
  const r = ROUTINES.find(x => x.id === id);
  if (!r) return;
  state.activeSession = {
    name: r.name,
    startedAt: nowStamp(),
    exercises: r.exercises.map(e => {
      const ex = exById(e.id);
      return { id: e.id, name: ex ? ex.name : e.id, targetSets: e.sets, targetReps: e.reps, sets: [] };
    })
  };
  // pré-remplit les séries
  state.activeSession.exercises.forEach(ex => {
    for (let i = 0; i < ex.targetSets; i++) ex.sets.push({ reps: ex.targetReps, weight: 0, done: false });
  });
  save(); render();
}
function startFreeSession() {
  state.activeSession = { name: 'Séance libre', startedAt: nowStamp(), exercises: [] };
  save(); render();
}

function renderSession() {
  const s = state.activeSession;
  if (!s) return renderWorkout();
  const totalVolume = s.exercises.reduce((a, ex) => a + ex.sets.reduce((b, st) => b + (st.done ? num(st.weight) * num(st.reps) : 0), 0), 0);
  const doneCount = s.exercises.reduce((a, ex) => a + ex.sets.filter(st => st.done).length, 0);
  const totalSets = s.exercises.reduce((a, ex) => a + ex.sets.length, 0);

  const cards = s.exercises.map((ex, exIdx) =>
    '<div class="exercise-card">' +
    '<div class="ex-head"><div class="ex-name" style="cursor:pointer" title="Voir l\'animation" onclick="openExerciseDetail(\'' + ex.id + '\')">' + esc(ex.name) + '</div>' +
    '<span class="ex-target">' + ex.sets.length + ' séries</span>' +
    '<button class="iconbtn" onclick="removeSessionExercise(' + exIdx + ')">' + I.x + '</button></div>' +
    ex.sets.map((st, setIdx) =>
      '<div class="set-row ' + (st.done ? 'done' : '') + '">' +
      '<span class="set-num">' + (setIdx + 1) + '</span>' +
      '<input type="number" inputmode="decimal" placeholder="kg" value="' + (num(st.weight) ? st.weight : '') + '" onchange="updateSet(' + exIdx + ',' + setIdx + ',\'weight\',this.value)">' +
      '<input type="number" inputmode="numeric" placeholder="reps" value="' + (num(st.reps) ? st.reps : '') + '" onchange="updateSet(' + exIdx + ',' + setIdx + ',\'reps\',this.value)">' +
      '<div class="set-check ' + (st.done ? 'done' : '') + '" onclick="toggleSet(' + exIdx + ',' + setIdx + ')">' + I.check + '</div>' +
      '</div>'
    ).join('') +
    '<button class="btn small secondary mt12" onclick="addSet(' + exIdx + ')">' + I.plus + ' Série</button>' +
    '</div>'
  ).join('');

  return '' +
    '<div class="stat-grid">' +
    '<div class="stat"><div class="stat-val">' + fmt(totalVolume) + ' kg</div><div class="stat-label">volume</div></div>' +
    '<div class="stat"><div class="stat-val">' + doneCount + ' / ' + totalSets + '</div><div class="stat-label">séries faites</div></div>' +
    '</div>' +
    '<div class="mt12">' + (cards || '<div class="empty">' + I.dumbbell + '<div>Ajoute des exercices pour commencer.</div></div>') + '</div>' +
    '<button class="btn secondary mt8" onclick="openLibrary(true)">' + I.plus + ' Ajouter un exercice</button>' +
    '<button class="btn mt12" onclick="finishSessionConfirm()">' + I.check + ' Terminer la séance</button>';
}

function toggleSet(exIdx, setIdx) {
  const s = state.activeSession; if (!s) return;
  const st = s.exercises[exIdx].sets[setIdx];
  st.done = !st.done;
  save();
  startRest(90);
  render();
}
function updateSet(exIdx, setIdx, field, value) {
  const s = state.activeSession; if (!s) return;
  s.exercises[exIdx].sets[setIdx][field] = num(value);
  save(); render();
}
function addSet(exIdx) {
  const s = state.activeSession; if (!s) return;
  const last = s.exercises[exIdx].sets[s.exercises[exIdx].sets.length - 1];
  s.exercises[exIdx].sets.push({ reps: last ? last.reps : 10, weight: last ? last.weight : 0, done: false });
  save(); render();
}
function removeSessionExercise(exIdx) {
  state.activeSession.exercises.splice(exIdx, 1);
  save(); render();
}
function addExerciseToSession(exId) {
  const ex = exById(exId); if (!ex) return;
  if (!state.activeSession) state.activeSession = { name: 'Séance libre', startedAt: nowStamp(), exercises: [] };
  const s = state.activeSession;
  s.exercises.push({ id: ex.id, name: ex.name, targetSets: 3, targetReps: 10, sets: [{ reps: 10, weight: 0, done: false }, { reps: 10, weight: 0, done: false }, { reps: 10, weight: 0, done: false }] });
  detailExId = null;
  save(); closeModal(); render();
}

function finishSessionConfirm() {
  const s = state.activeSession; if (!s) return;
  const doneCount = s.exercises.reduce((a, ex) => a + ex.sets.filter(st => st.done).length, 0);
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Terminer la séance</div></div>' +
    '<p class="muted">' + doneCount + ' série(s) validée(s). Enregistrer cette séance dans l\u2019historique ?</p>' +
    '<div class="row mt16"><button class="btn secondary grow" onclick="closeModal()">Annuler</button>' +
    '<button class="btn grow" onclick="finishSession()">Enregistrer</button></div>'
  );
}
function finishSession() {
  const s = state.activeSession; if (!s) return;
  const volume = s.exercises.reduce((a, ex) => a + ex.sets.reduce((b, st) => b + (st.done ? num(st.weight) * num(st.reps) : 0), 0), 0);
  const d = new Date();
  const date = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  state.workouts.unshift({
    id: nowStamp(), name: s.name, date: date,
    exercises: s.exercises.map(ex => ({ name: ex.name, sets: ex.sets.filter(st => st.done) })),
    volume: Math.round(volume), durationMin: Math.max(1, Math.round((nowStamp() - s.startedAt) / 60000))
  });
  state.activeSession = null;
  save(); closeModal(); render();
}
function cancelSessionConfirm() {
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Abandonner la séance</div></div>' +
    '<p class="muted">Les données non enregistrées seront perdues.</p>' +
    '<div class="row mt16"><button class="btn secondary grow" onclick="closeModal()">Continuer</button>' +
    '<button class="btn danger grow" onclick="cancelSession()">Abandonner</button></div>'
  );
}
function cancelSession() { state.activeSession = null; save(); closeModal(); render(); }

function deleteWorkout(i) {
  state.workouts.splice(i, 1);
  save(); render();
}

/* ---------- Bibliothèque d'exercices ---------- */
function openLibrary(fromSession) {
  libraryFromSession = !!fromSession;
  equipFilter = new Set();
  const cats = [...new Set(EXERCISES.map(e => e.cat))];
  const filterHtml = cats.map(c => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('');
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Exercices</div><button class="iconbtn" onclick="closeModal()">' + I.x + '</button></div>' +
    '<div class="searchbar">' + I.search + '<input id="ex-search" placeholder="Rechercher…" oninput="applyExFilter(this.value)" value=""></div>' +
    '<div class="row"><select id="ex-cat" onchange="applyExFilter($(\'ex-search\').value)"><option value="">Tous les groupes</option>' + filterHtml + '</select></div>' +
    '<div class="equip-label">Équipement disponible</div>' +
    '<div id="equip-filter" class="equip-filter"></div>' +
    '<div id="ex-results" class="mt12"></div>' +
    '<div id="ex-count" class="ex-count"></div>'
  );
  renderEquipFilter();
  applyExFilter('');
}

function renderEquipFilter() {
  const counts = {};
  EQUIPMENTS.forEach(e => counts[e] = EXERCISES.filter(x => x.eq === e).length);
  $('equip-filter').innerHTML = EQUIPMENTS.map(e =>
    '<button class="fchip' + (equipFilter.has(e) ? ' on' : '') + '" onclick="toggleEquip(\'' + e + '\')">' + e + '<span class="cnt">' + counts[e] + '</span></button>'
  ).join('') + (equipFilter.size ? '<button class="fchip clear" onclick="clearEquip()">Tout effacer</button>' : '');
}

function toggleEquip(eq) {
  if (equipFilter.has(eq)) equipFilter.delete(eq); else equipFilter.add(eq);
  renderEquipFilter(); applyExFilter();
}

function clearEquip() { equipFilter = new Set(); renderEquipFilter(); applyExFilter(); }

function applyExFilter(q) {
  if (q === undefined && $('ex-search')) q = $('ex-search').value;
  q = (q || '').toLowerCase().trim();
  const cat = $('ex-cat') ? $('ex-cat').value : '';
  const list = EXERCISES.filter(e =>
    (!cat || e.cat === cat) &&
    (!q || e.name.toLowerCase().includes(q)) &&
    (equipFilter.size === 0 || equipFilter.has(e.eq))
  );
  $('ex-results').innerHTML = list.map(e =>
    '<div class="list-item" style="cursor:pointer" onclick="' + (libraryFromSession ? 'addExerciseToSession' : 'viewExercise') + '(\'' + e.id + '\')">' +
    exImg(e.id, e.name) +
    '<div class="li-main"><div class="li-title">' + esc(e.name) + '</div><div class="li-sub">' + e.cat + ' · ' + e.eq + '</div></div>' +
    '<div class="li-badge">' + (libraryFromSession ? I.plus : I.back) + '</div></div>'
  ).join('') || '<div class="empty">' + I.dumbbell + '<div>Aucun exercice pour ces filtres.</div></div>';
  $('ex-count').innerHTML = list.length + ' exercice' + (list.length > 1 ? 's' : '');
}
function viewExercise(id) {
  const e = exById(id); if (!e) return;
  closeModal();
  openExerciseDetail(id);
}

/* ---------- Fiche exercice détaillée (À propos / Historique / Progression / Records) ---------- */
function openExerciseDetail(id) { detailExId = id; exDetailTab = 'about'; render(); }
function closeExerciseDetail() { disposeT3D(); detailExId = null; render(); }
function setExTab(t) {
  if (exDetailTab === 'about' && t !== 'about') disposeT3D();
  exDetailTab = t;
  renderExerciseDetail();
}
function setT3DSex(s) {
  if (t3dSex === s) return;
  t3dSex = s;
  renderExerciseDetail();
}

function renderExerciseDetail() {
  const e = exById(detailExId);
  if (!e) { closeExerciseDetail(); return; }
  $('topbar').innerHTML = '<button class="iconbtn" onclick="closeExerciseDetail()">' + I.back + '</button>' +
    '<div class="title" style="flex:1;text-align:center">' + esc(e.name) + '</div>' +
    '<div style="width:36px"></div>';
  $('bottomnav').innerHTML = '';
  $('screen').innerHTML = exDetailBody(e);
  if (exDetailTab === 'about') mountT3D(e);
  window.scrollTo(0, 0);
}

function exDetailBody(e) {
  const tabs = [['about', 'À propos'], ['history', 'Historique'], ['progress', 'Progression'], ['records', 'Records']];
  const tabbar = '<div class="extabs">' + tabs.map(t =>
    '<button class="extab' + (exDetailTab === t[0] ? ' on' : '') + '" onclick="setExTab(\'' + t[0] + '\')">' + t[1] + '</button>'
  ).join('') + '</div>';
  let body = '';
  if (exDetailTab === 'about') body = exAbout(e);
  else if (exDetailTab === 'history') body = exHistoryTab(e);
  else if (exDetailTab === 'progress') body = exProgressTab(e);
  else body = exRecordsTab(e);
  return tabbar + body;
}

function exAbout(e) {
  const t3 = T3D && T3D[e.id];
  const chips = '<div class="row mt12"><span class="chip">' + esc(e.cat) + '</span><span class="chip">' + esc(e.eq) + '</span></div>';
  if (t3) {
    const muscles = (t3.muscles && t3.muscles.length)
      ? '<div class="section-title">Muscles ciblés</div><div class="t3d-muscles">' + t3.muscles.map(m => '<span class="chip" title="Intensité ' + Math.round(m.share * 100) + ' %">' + esc(m.name) + '</span>').join('') + '</div>'
      : '';
    return '<div class="t3d-stage"><canvas id="t3d-canvas"></canvas></div>' +
      '<div class="t3d-hint">Glisse pour tourner · molette pour zoomer</div>' +
      '<div class="sextoggle">' +
      '<button class="sexbtn' + (t3dSex === 'male' ? ' on' : '') + '" onclick="setT3DSex(\'male\')">Homme</button>' +
      '<button class="sexbtn' + (t3dSex === 'female' ? ' on' : '') + '" onclick="setT3DSex(\'female\')">Femme</button>' +
      '</div>' +
      chips + muscles +
      '<button class="btn mt16" onclick="addExerciseToSession(\'' + e.id + '\')">' + I.plus + ' Ajouter à la séance</button>';
  }
  return chips +
    '<div class="section-title">Animation 3D</div>' +
    '<p class="small" style="line-height:1.55">Animation indisponible hors connexion.</p>' +
    '<button class="btn mt16" onclick="addExerciseToSession(\'' + e.id + '\')">' + I.plus + ' Ajouter à la séance</button>';
}

function mountT3D(e) {
  disposeT3D();
  const t3 = T3D && T3D[e.id];
  if (!t3 || !window.TalktoFit) return;
  const canvas = document.getElementById('t3d-canvas');
  if (!canvas) return;
  try {
    t3dPlayer = new window.TalktoFit.ExercisePlayer(canvas, { data: 'vendor/talktofit', accent: '#f97316' });
    t3dPlayer.load(t3.slug, t3dSex, (t3.muscles || []).map(m => m.share)).catch(function (err) {
      console.error('3D load failed:', err);
    });
  } catch (err) {
    console.error('3D init failed:', err);
  }
}

function disposeT3D() {
  if (t3dPlayer) { try { t3dPlayer.dispose(); } catch (e) { /* ignore */ } t3dPlayer = null; }
}

function epley(w, r) { return Math.round(w * (1 + r / 30)); }
function daysAgo(ts) { return Math.max(0, Math.round((Date.now() - ts) / 86400000)); }

function exHistory(exName) {
  const res = [];
  for (const w of state.workouts) {
    const ex = w.exercises.find(x => x.name === exName);
    if (ex && ex.sets.length) res.push({ id: w.id, date: w.date, name: w.name, sets: ex.sets });
  }
  return res;
}

function exHistoryTab(e) {
  const hist = exHistory(e.name);
  if (!hist.length) return '<div class="empty">' + I.dumbbell + '<div>Aucune séance enregistrée pour cet exercice.</div></div>';
  let html = '';
  for (const h of hist) {
    const rows = h.sets.map((s, i) => {
      const w = num(s.weight), r = num(s.reps);
      const one = w > 0 ? epley(w, r) : null;
      return '<tr><td>' + (i + 1) + '</td><td>' + (w > 0 ? fmt(w) + ' kg × ' + fmt(r) : fmt(r) + ' reps') + '</td><td>' + (one !== null ? one + ' kg' : '—') + '</td></tr>';
    }).join('');
    html += '<div class="card"><div class="li-title">' + esc(h.name) + '</div><div class="li-sub">' + esc(h.date) + '</div>' +
      '<table class="hist-table"><thead><tr><th>#</th><th>Poids × reps</th><th>1RM</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  return html;
}

function exProgressTab(e) {
  const hist = exHistory(e.name).slice().reverse();
  if (!hist.length) return '<div class="empty">' + I.activity + '<div>Pas encore de données de progression.</div></div>';
  const hasWeight = hist.some(h => h.sets.some(s => num(s.weight) > 0));
  const points = hist.map(h => {
    let v = 0;
    for (const s of h.sets) {
      const w = num(s.weight), r = num(s.reps);
      const perf = hasWeight ? (w > 0 ? epley(w, r) : 0) : r;
      if (perf > v) v = perf;
    }
    return { v, ts: h.id, date: h.date };
  });
  const last = points[points.length - 1];
  const unit = hasWeight ? 'kg' : 'reps';
  return '<div class="section-title">' + (hasWeight ? 'Force estimée (1RM)' : 'Répétitions max') + '</div>' +
    '<div class="card">' + lineChart(points) + '</div>' +
    '<div class="mt12 row" style="justify-content:space-between"><span class="small muted">Dernière perf.</span><b>' + fmt(last.v) + ' ' + unit + '</b></div>' +
    '<div class="row" style="justify-content:space-between"><span class="small muted">Enregistrée</span><b>' + daysAgo(last.ts) + ' j</b></div>' +
    (points.length < 2 ? '<div class="mt8 small muted">Encore une seule séance — reviens après la suivante pour voir la courbe.</div>' : '');
}

function exRecordsTab(e) {
  const hist = exHistory(e.name);
  if (!hist.length) return '<div class="empty">' + I.target + '<div>Aucun record pour cet exercice.</div></div>';
  let maxWeight = null, maxReps = null, max1RM = null, maxSessVol = null, maxSetVol = null;
  let mwD = '', mrD = '', m1D = '', msvD = '', mssvD = '';
  for (const h of hist) {
    let sessVol = 0;
    for (const s of h.sets) {
      const w = num(s.weight), r = num(s.reps), setVol = w * r;
      sessVol += setVol;
      if (w > 0) {
        const one = epley(w, r);
        if (max1RM === null || one > max1RM) { max1RM = one; m1D = h.date; }
        if (maxWeight === null || w > maxWeight) { maxWeight = w; mwD = h.date; }
        if (maxSetVol === null || setVol > maxSetVol) { maxSetVol = setVol; mssvD = h.date; }
      }
      if (maxReps === null || r > maxReps) { maxReps = r; mrD = h.date; }
    }
    if (maxSessVol === null || sessVol > maxSessVol) { maxSessVol = sessVol; msvD = h.date; }
  }
  const rows = [];
  if (max1RM !== null) rows.push(['1RM estimé', m1D, fmt(max1RM) + ' kg']);
  if (maxWeight !== null) rows.push(['Poids max', mwD, fmt(maxWeight) + ' kg']);
  if (maxReps !== null) rows.push(['Reps max', mrD, fmt(maxReps) + ' reps']);
  if (maxSessVol > 0) rows.push(['Volume max séance', msvD, fmt(maxSessVol) + ' kg']);
  if (maxSetVol > 0) rows.push(['Volume max série', mssvD, fmt(maxSetVol) + ' kg']);
  if (!rows.length) return '<div class="empty">' + I.target + '<div>Aucun record enregistré.</div></div>';
  return '<div class="card">' + rows.map(x =>
    '<div class="rec-row"><div><div class="rec-label">' + x[0] + '</div><div class="rec-date">' + esc(x[1]) + '</div></div><div class="rec-val">' + x[2] + '</div></div>'
  ).join('') + '</div>';
}

function lineChart(points) {
  const W = 320, H = 110, padL = 6, padR = 6, padT = 10, padB = 6;
  const vals = points.map(p => p.v);
  const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  const range = (max - min) || 1;
  const n = points.length;
  const px = i => padL + (n === 1 ? (W - padL - padR) / 2 : (i / (n - 1)) * (W - padL - padR));
  const py = v => H - padB - ((v - min) / range) * (H - padB - padT);
  const coords = points.map((p, i) => [px(i), py(p.v)]);
  const last = coords[n - 1];
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block">';
  if (n > 1) {
    const poly = coords.map(c => c[0].toFixed(1) + ',' + c[1].toFixed(1)).join(' ');
    s += '<polyline points="' + poly + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  s += '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="4" fill="var(--accent)"/>';
  s += '</svg>';
  return s;
}

/* ---------- Minuteur de repos ---------- */
let restTimerId = null;
let restDeadline = null;
function startRest(seconds) {
  clearInterval(restTimerId);
  restDeadline = Date.now() + seconds * 1000;
  const el = $('rest-timer');
  el.classList.remove('hidden');
  el.innerHTML = '<div class="rt-label">Repos</div><div class="rt-time">' + seconds + 's</div>' +
    '<button class="rt-close" onclick="stopRest()">terminer</button>';
  tickRest();
  restTimerId = setInterval(tickRest, 1000);
}
function tickRest() {
  if (!restDeadline) return;
  const left = Math.max(0, Math.round((restDeadline - Date.now()) / 1000));
  const t = $('rest-timer');
  const timeEl = t ? t.querySelector('.rt-time') : null;
  if (timeEl) timeEl.textContent = left + 's';
  if (left <= 0) stopRest();
}
function stopRest() {
  clearInterval(restTimerId);
  restTimerId = null;
  restDeadline = null;
  const el = $('rest-timer');
  if (el) el.classList.add('hidden');
}
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && restDeadline) tickRest();
});

/* ---------- Écran : Profil ---------- */
function renderProfile() {
  const p = state.profile;
  const n = computeNutrition(p);
  const chart = weightChart();
  const weights = state.weightLog.map((w, i) =>
    '<div class="list-item"><div class="li-main"><div class="li-title">' + fmt(w.weight) + ' kg</div><div class="li-sub">' + fmtDate(w.date) + '</div></div>' +
    '<button class="iconbtn" onclick="removeWeight(' + i + ')">' + I.trash + '</button></div>'
  ).join('');

  return '' +
    '<div class="card">' +
    '<div class="row"><div style="flex:1"><div style="font-weight:800;font-size:18px">' + (p.name ? esc(p.name) : 'Sportif') + '</div>' +
    '<div class="small muted">' + p.age + ' ans · ' + p.height + ' cm · ' + fmt(p.weight) + ' kg</div>' +
    '<div class="mt8"><span class="chip">' + goalLabel(p.goal) + '</span> <span class="chip">' + (ACTIVITY.find(a => a.v === p.activity) || {}).label + '</span></div></div>' +
    '<button class="iconbtn" onclick="editProfile()">' + I.edit + '</button></div>' +
    '</div>' +

    '<div class="section-title">Objectifs nutrition</div>' +
    '<div class="card stat-grid">' +
    '<div class="stat"><div class="stat-val">' + fmt(n.target) + '</div><div class="stat-label">kcal / jour</div></div>' +
    '<div class="stat"><div class="stat-val">' + fmt(n.protein) + ' g</div><div class="stat-label">protéines</div></div>' +
    '<div class="stat"><div class="stat-val">' + fmt(n.carbs) + ' g</div><div class="stat-label">glucides</div></div>' +
    '<div class="stat"><div class="stat-val">' + fmt(n.fat) + ' g</div><div class="stat-label">lipides</div></div>' +
    '</div>' +
    '<button class="btn secondary mt12" onclick="editProfile()">' + I.edit + ' Modifier mon profil</button>' +

    '<div class="section-title">Poids</div>' +
    '<div class="card">' +
    (chart ? '<div class="row"><div style="flex:1">' + chart + '</div></div>' : '<div class="small muted">Enregistre ton premier poids.</div>') +
    '<div class="mt12"><button class="btn secondary" onclick="openWeightModal()">' + I.plus + ' Enregistrer le poids</button></div>' +
    '<div class="mt8">' + weights + '</div>' +
    '</div>' +

    '<div class="section-title">Données</div>' +
    '<div class="card">' +
    '<button class="btn secondary" onclick="exportData()">Exporter mes données (JSON)</button>' +
    '<button class="btn danger mt12" onclick="clearData()">Effacer toutes les données</button>' +
    '</div>' +
    '<div class="disclaimer">Animations d\u2019exercices : OwnGym exercise library, licence CC BY 4.0 (creativecommons.org/licenses/by/4.0).</div>' +
    '<div class="disclaimer">Acier — beta. Calculs nutritionnels (Mifflin-St Jeor) : estimation indicative, ne remplace pas un avis médical ou un professionnel de santé.</div>';
}

function weightChart() {
  const w = state.weightLog;
  if (w.length < 2) return '';
  const vals = w.slice(0, 60).reverse();
  const min = Math.min(...vals.map(v => v.weight)) - 1;
  const max = Math.max(...vals.map(v => v.weight)) + 1;
  const W = 320, H = 90, pad = 6;
  const pts = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v.weight - min) / (max - min)) * (H - pad * 2);
    return x.toFixed(1) + ',' + y.toFixed(1);
  }).join(' ');
  const last = vals[vals.length - 1];
  const lx = pad + ((vals.length - 1) / (vals.length - 1)) * (W - pad * 2);
  const ly = H - pad - ((last.weight - min) / (max - min)) * (H - pad * 2);
  return '<svg width="100%" viewBox="0 0 ' + W + ' ' + H + '">' +
    '<polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="' + lx + '" cy="' + ly + '" r="4" fill="var(--accent)"/></svg>';
}

function openWeightModal() {
  const current = state.weightLog[0] ? state.weightLog[0].weight : state.profile.weight;
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Enregistrer le poids</div><button class="iconbtn" onclick="closeModal()">' + I.x + '</button></div>' +
    '<div class="field-group"><label class="field">Poids (kg)</label><input type="number" id="w-input" inputmode="decimal" value="' + current + '"></div>' +
    '<button class="btn mt12" onclick="saveWeight()">Enregistrer</button>'
  );
}
function saveWeight() {
  const w = num($('w-input').value);
  if (w <= 0) return;
  state.weightLog.unshift({ date: dayKey(0), weight: w });
  state.profile.weight = w;
  save(); closeModal(); render();
}
function removeWeight(i) { state.weightLog.splice(i, 1); save(); render(); }

/* ---------- Export / effacement ---------- */
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'acier-donnees.json';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
function clearData() {
  showModal(
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head"><div class="sh-title">Tout effacer</div></div>' +
    '<p class="muted">Cette action supprime définitivement profil, séances, journal et poids. Impossible à annuler.</p>' +
    '<div class="row mt16"><button class="btn secondary grow" onclick="closeModal()">Annuler</button>' +
    '<button class="btn danger grow" onclick="doClearData()">Tout effacer</button></div>'
  );
}
function doClearData() {
  safeStore.removeItem(KEY);
  state = defaultState();
  closeModal(); render();
}

/* ---------- Onboarding (premier lancement / édition) ---------- */
function renderOnboardingScreen() {
  $('topbar').innerHTML = '<div class="brand"><span class="dot"></span>Acier</div><div class="spacer"></div>';
  $('bottomnav').innerHTML = '';
  $('screen').innerHTML = onboardingForm();
}
function onboardingForm() {
  const p = state.profile || { name: '', sex: 'homme', age: 25, height: 175, weight: 70, activity: 2, goal: 'prise', targetWeight: 75, pace: 0.25 };
  const actHtml = ACTIVITY.map(a =>
    '<button class="opt' + (p.activity === a.v ? ' active' : '') + '" onclick="setOnboard(\'activity\',' + a.v + ')">' +
    '<div><div class="opt-title">' + a.label + '</div><div class="opt-desc">' + a.desc + '</div></div></button>'
  ).join('');
  const goalHtml = GOALS.map(g =>
    '<button class="goal' + (p.goal === g.id ? ' active' : '') + '" onclick="setOnboard(\'goal\',\'' + g.id + '\')">' +
    '<div class="goal-icon">' + I[g.icon] + '</div><div class="goal-label">' + g.label + '</div><div class="goal-desc">' + g.desc + '</div></button>'
  ).join('');
  const showTarget = (p.goal === 'perte' || p.goal === 'prise' || p.goal === 'seche');
  const showPace = (p.goal === 'perte' || p.goal === 'prise');

  return '' +
    '<div style="padding:8px 0 4px"><div style="font-size:24px;font-weight:800;line-height:1.15">' + (editingProfile ? 'Modifier ton profil' : 'Bienvenue sur Acier') + '</div>' +
    '<div class="muted mt8">' + (editingProfile ? '' : 'Quelques infos pour calculer tes calories et tes macros.') + '</div></div>' +

    '<div class="field-group mt16"><label class="field">Prénom (facultatif)</label><input type="text" id="ob-name" value="' + esc(p.name) + '" placeholder="Ton prénom"></div>' +
    '<div class="field-group"><label class="field">Sexe</label><div class="seg">' +
    '<button class="' + (p.sex === 'homme' ? 'active' : '') + '" onclick="setOnboard(\'sex\',\'homme\')">Homme</button>' +
    '<button class="' + (p.sex === 'femme' ? 'active' : '') + '" onclick="setOnboard(\'sex\',\'femme\')">Femme</button></div></div>' +
    '<div class="row"><div class="field-group grow"><label class="field">Âge</label><input type="number" id="ob-age" inputmode="numeric" value="' + p.age + '"></div>' +
    '<div class="field-group grow"><label class="field">Taille (cm)</label><input type="number" id="ob-height" inputmode="numeric" value="' + p.height + '"></div></div>' +
    '<div class="field-group"><label class="field">Poids (kg)</label><input type="number" id="ob-weight" inputmode="decimal" value="' + p.weight + '"></div>' +

    '<div class="field-group"><label class="field">Niveau d\u2019activité</label><div class="opt-list">' + actHtml + '</div></div>' +
    '<div class="field-group"><label class="field">Ton objectif</label><div class="goal-grid">' + goalHtml + '</div></div>' +
    (showTarget ? '<div class="row"><div class="field-group grow"><label class="field">Poids cible (kg)</label><input type="number" id="ob-target" inputmode="decimal" value="' + p.targetWeight + '"></div>' +
      (showPace ? '<div class="field-group grow"><label class="field">Rythme (kg/semaine)</label><input type="number" id="ob-pace" inputmode="decimal" step="0.05" value="' + p.pace + '"></div>' : '') + '</div>' : '') +

    '<button class="btn mt16" onclick="saveOnboarding()">' + (editingProfile ? 'Enregistrer' : 'Commencer') + '</button>' +
    (editingProfile ? '<button class="btn secondary mt12" onclick="cancelOnboarding()">Annuler</button>' : '') +
    '<div class="disclaimer">Tes données restent sur ton appareil, aucun compte, aucune synchronisation.</div>';
}
function setOnboard(field, value) {
  if (!state.profile) state.profile = { name: '', sex: 'homme', age: 25, height: 175, weight: 70, activity: 2, goal: 'prise', targetWeight: 75, pace: 0.25 };
  state.profile[field] = value;
  $('screen').innerHTML = onboardingForm();
}
function saveOnboarding() {
  const p = state.profile || {};
  p.name = $('ob-name').value.trim();
  p.sex = p.sex || 'homme';
  p.age = num($('ob-age').value) || p.age;
  p.height = num($('ob-height').value) || p.height;
  p.weight = num($('ob-weight').value) || p.weight;
  const target = $('ob-target'); if (target) p.targetWeight = num(target.value);
  const pace = $('ob-pace'); if (pace) p.pace = num(pace.value);
  if (p.age < 10 || p.age > 100 || p.height < 100 || p.weight < 30) { alert('Vérifie l\u2019âge, la taille et le poids.'); return; }
  state.profile = p;
  if (!state.weightLog.length) state.weightLog.unshift({ date: dayKey(0), weight: p.weight });
  editingProfile = false;
  save(); render();
}
function editProfile() { editingProfile = true; tab = 'profile'; $('screen').innerHTML = onboardingForm(); }
function cancelOnboarding() { editingProfile = false; render(); }

/* ---------- Thème ---------- */
function toggleTheme() {
  state.settings.theme = state.settings.theme === 'light' ? 'dark' : 'light';
  save(); render();
}

/* ---------- Modal ---------- */
function showModal(html) {
  const m = $('modal-root');
  m.innerHTML = '<div class="sheet">' + html + '</div>';
  m.classList.remove('hidden');
}
function closeModal() { $('modal-root').classList.add('hidden'); }
$('modal-root').addEventListener('click', function (e) { if (e.target === this) closeModal(); });

/* ---------- Démarrage ---------- */
applyTheme();
render();
/* Charger le mapping 3D (TalktoFit) — échec silencieux = repli sur les GIF */
fetch('acer-t3d.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
  if (d) { T3D = d; if (detailExId) renderExerciseDetail(); }
}).catch(function () { T3D = null; });
