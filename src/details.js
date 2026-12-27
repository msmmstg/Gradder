// Sculpt brushes per part. Coordinates are part-local metres: origin at part centre,
// +y up, +z person's front, x lateral. strength > 0 pushes out, < 0 pushes in.
const b = (type, center, radius, strength) => ({ type, center, radius, strength });
const mirror = (f) => [-1, 1].flatMap(f);

const HEAD = () => [
  b('push', [0, -0.01, 0.13], 0.025, 0.8),                    // nose
  b('push', [0, 0.04, 0.12], 0.05, 0.4),                      // nose bridge
  ...mirror((s) => [
    b('push', [s * 0.04, 0.06, 0.115], 0.04, 0.45),           // brow ridge
    b('push', [s * 0.045, 0.03, 0.12], 0.022, -0.7),          // eye socket
    b('push', [s * 0.07, -0.04, 0.1], 0.04, 0.4),             // cheek
    b('push', [s * 0.13, 0, -0.01], 0.03, 0.6),               // ear
    b('push', [s * 0.13, 0, -0.01], 0.015, -0.3),             // ear hollow
  ]),
  b('push', [0, -0.065, 0.12], 0.02, 0.5),                    // upper lip
  b('push', [0, -0.085, 0.115], 0.02, 0.55),                  // lower lip
  b('push', [0, -0.12, 0.1], 0.035, 0.6),                     // chin
  b('smooth', [0, 0, 0], 0.15, 0.3),
];

const TORSO = () => [
  ...mirror((s) => [
    b('push', [s * 0.09, 0.1, 0.12], 0.08, 0.7),              // pec
    b('push', [s * 0.07, 0.22, 0.09], 0.05, 0.4),             // collarbone
    b('push', [s * 0.19, 0.18, 0], 0.07, 0.3),                // shoulder
  ]),
  b('push', [0, 0, -0.12], 0.04, -0.6),                       // spine groove
  b('pinch', [0, 0.02, 0.12], 0.03, 0.4),                     // sternum
  b('smooth', [0, 0, 0], 0.25, 0.3),
];

const PELVIS = () => [
  b('push', [0, 0, -0.11], 0.1, 0.4),                         // glutes
  b('smooth', [0, 0, 0], 0.2, 0.3),
];

const UPPER_ARM = () => [
  b('push', [0, 0.05, 0], 0.07, 0.5),                         // bicep/delt mass
  b('pinch', [0, -0.15, 0], 0.05, 0.4),                       // elbow
];

const FORE_ARM = () => [
  b('pinch', [0, 0.15, 0], 0.05, 0.3),                        // elbow
  b('pinch', [0, -0.1, 0], 0.045, 0.6),                       // wrist taper
  b('push', [0, -0.15, 0], 0.06, 0.9),                        // hand
  b('push', [0, -0.15, 0.02], 0.035, 0.4),
];

const UPPER_LEG = () => [
  b('push', [0, 0.05, 0.05], 0.09, 0.4),                      // quad
  b('pinch', [0, -0.2, 0.03], 0.06, 0.4),                     // knee
];

const SHIN = (s = 1) => [
  b('pinch', [0, 0.2, 0.03], 0.05, 0.3),                      // knee
  b('push', [0, 0.07, -0.06], 0.07, 0.8),                     // calf bulge
  b('pinch', [0, -0.12, 0], 0.05, 0.6),                       // ankle taper
  b('push', [0, -0.2, 0.07], 0.07, 0.9),                      // foot
  b('push', [0, -0.2, 0.13], 0.04, 0.5),                      // toes
];

const TABLE = {
  head: HEAD, torso: TORSO, pelvis: PELVIS,
  upperArmL: UPPER_ARM, upperArmR: UPPER_ARM, foreArmL: FORE_ARM, foreArmR: FORE_ARM,
  upperLegL: UPPER_LEG, upperLegR: UPPER_LEG, shinL: SHIN, shinR: SHIN,
};

export const detailBrushes = (partName) => (TABLE[partName] ? TABLE[partName]() : []);
