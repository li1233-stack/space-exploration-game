// STARLIGHT SURVEY — tuning, world sizes and the fiction's numbers.
// One file, one job: every magic number the other files use lives here so a
// balance change is a one-line edit and the rules stay readable.

/** Logical canvas size. The map is drawn whole: no camera, so every shot shows the full star chart. */
export const VIEW = { width: 1280, height: 800 };

/** Fixed simulation step, seconds. Physics and the screenshot scenes both run on this. */
export const STEP = 1 / 60;

/** Ship handling: thrust acceleration, top speed, and how fast drift bleeds off. */
export const SHIP = {
  radius: 11,
  accel: 240,
  maxSpeed: 190,
  drag: 0.10,
  turnRate: 0,
};

/** Fuel: what a full tank holds and what each action burns. */
export const FUEL = {
  max: 100,
  start: 100,
  thrustPerSecond: 0.55,
  scanCost: 2,
  mineCost: 2,
  /** Credits paid per unit of fuel when refuelling at Haven Station. */
  refuelPrice: 0.25,
};

/** How close the ship must be to act on a world (measured from the world's edge). */
export const RANGE = {
  scan: 95,
  mine: 30,
  dock: 46,
};

/** The mission: how many worlds must be surveyed before the ship may come home. */
export const MISSION = {
  worlds: 6,
  scanReward: 40,
  oreValue: 15,
  /** Score bonus for finishing fast: 2 points per second under this par time. */
  parSeconds: 300,
  timeBonusPerSecond: 2,
};

/** Adrift with an empty tank: seconds of drift left before the run is stranded. */
export const STRANDED_AFTER_SECONDS = 8;

/** Where Haven Station sits, and how big it is. */
export const STATION = { x: 108, y: 400, radius: 34 };

/** World kinds: colour, survey reward flavour and what a scan finds there. */
export const WORLD_KINDS = [
  {
    key: 'rocky',
    label: 'Rocky World',
    base: '#b0703c',
    dark: '#6e3f1d',
    light: '#d99a5b',
    findings: [
      'canyon networks cut by an ancient riverbed',
      'iron-rich ridges, good for spare hull plate',
    ],
  },
  {
    key: 'ice',
    label: 'Ice World',
    base: '#a8c8e0',
    dark: '#5d84a8',
    light: '#e8f4ff',
    findings: [
      'a frozen ocean under the crust, still liquid below',
      'geysers venting vapour into a thin sky',
    ],
  },
  {
    key: 'gas',
    label: 'Gas Giant',
    base: '#d8a860',
    dark: '#8a5f28',
    light: '#f0d090',
    findings: [
      'storm bands wider than a moon, calm at the core',
      'helium-3 traces in the upper cloud decks',
    ],
  },
  {
    key: 'lava',
    label: 'Lava World',
    base: '#7a2018',
    dark: '#3d0d08',
    light: '#ff7a30',
    findings: [
      'rivers of molten rock, still flowing at dusk',
      'obsidian plains cracked by fresh quakes',
    ],
  },
  {
    key: 'ocean',
    label: 'Ocean World',
    base: '#2a7a9e',
    dark: '#14425e',
    light: '#6ec8d8',
    findings: [
      'shallow seas over a warm, mineral-rich floor',
      'plankton blooms glowing along the currents',
    ],
  },
  {
    key: 'desert',
    label: 'Desert World',
    base: '#c8a860',
    dark: '#8a6f30',
    light: '#ecd090',
    findings: [
      'dune seas hiding a buried river valley',
      'glass fields where lightning struck the sand',
    ],
  },
  {
    key: 'jungle',
    label: 'Jungle World',
    base: '#3d7a3a',
    dark: '#1d4a20',
    light: '#7ac878',
    findings: [
      'canopy forests breathing out oxygen-rich air',
      'a river delta full of unfamiliar spores',
    ],
  },
  {
    key: 'ruins',
    label: 'Ruined World',
    base: '#7a6a9e',
    dark: '#453a68',
    light: '#b8a8d8',
    findings: [
      'silent stone rings, older than any chart',
      'a beacon, dead for centuries, still warm',
    ],
  },
];

/** Invented world names, dealt out one per world from the seed. */
export const WORLD_NAMES = [
  'THALEA', 'VESKAR', 'ORRIN', 'KELDA', 'MARROW', 'SOLENNE',
  'BRYN', 'TALOS', 'YSSAR', 'NEMIRA', 'QUELL', 'OSSA',
  'PIRIN', 'HALDOR', 'VESSA', 'ORMUND',
];

/** How far apart worlds sit, and the margin that keeps them on the chart. */
export const LAYOUT = {
  minSeparation: 190,
  marginX: 230,
  marginTop: 150,
  marginBottom: 130,
  marginRight: 90,
};
