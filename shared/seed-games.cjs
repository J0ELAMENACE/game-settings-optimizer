// Seuils de score (0-100, cf. moteur) à partir desquels chaque palier devient jouable.
const DEMAND = {
  light: { low: 0, medium: 15, high: 30, ultra: 45 },
  moderate: { low: 0, medium: 25, high: 45, ultra: 65 },
  heavy: { low: 0, medium: 35, high: 60, ultra: 80 },
  extreme: { low: 0, medium: 40, high: 65, ultra: 85 },
};

const TIERS = ['low', 'medium', 'high', 'ultra'];

const BASE = {
  low: { preset: 'Bas', textures: 'Bas', shadows: 'Bas', anti_aliasing: 'FXAA', effects: 'Bas', view_distance: 'Moyen' },
  medium: { preset: 'Moyen', textures: 'Moyen', shadows: 'Moyen', anti_aliasing: 'TAA', effects: 'Moyen', view_distance: 'Moyen' },
  high: { preset: 'Élevé', textures: 'Élevé', shadows: 'Élevé', anti_aliasing: 'TAA', effects: 'Élevé', view_distance: 'Élevé' },
  ultra: { preset: 'Ultra', textures: 'Ultra', shadows: 'Ultra', anti_aliasing: 'TAA', effects: 'Ultra', view_distance: 'Ultra' },
};

const UPSCALE = {
  low: 'Performance',
  medium: 'Équilibré',
  high: 'Qualité',
  ultra: 'Qualité',
};

const RT = { low: 'Désactivé', medium: 'Désactivé', high: 'Moyen', ultra: 'Élevé' };

function buildPresets(game) {
  const thresholds = DEMAND[game.demand];
  return TIERS.map((tier) => {
    const settings = { ...BASE[tier] };
    if (game.esport) {
      settings.anti_aliasing = tier === 'low' ? 'Désactivé' : 'MSAA 2x';
      settings.effects = tier === 'ultra' ? 'Élevé' : 'Bas';
      settings.note = 'Jeu compétitif : privilégier les FPS (≥ taux de rafraîchissement).';
    }
    if (game.upscaling) settings.upscaling = `${game.upscaling} ${UPSCALE[tier]}`;
    if (game.rayTracing) settings.ray_tracing = RT[tier];
    if (game.vramHeavy && tier === 'ultra') settings.note = 'Textures Ultra : 12 Go de VRAM recommandés.';
    Object.assign(settings, (game.overrides && game.overrides[tier]) || {});
    return { tier, min_score: thresholds[tier], settings };
  });
}

const GAMES = [
  { slug: 'cyberpunk-2077', name: 'Cyberpunk 2077', year: 2020, genres: ['RPG', 'Shooter'], demand: 'extreme', upscaling: 'DLSS/FSR', rayTracing: true, vramHeavy: true,
    overrides: { ultra: { ray_tracing: 'Path tracing (RTX 4080+)' } } },
  { slug: 'alan-wake-2', name: 'Alan Wake 2', year: 2023, genres: ['Adventure'], demand: 'extreme', upscaling: 'DLSS/FSR', rayTracing: true, vramHeavy: true },
  { slug: 'black-myth-wukong', name: 'Black Myth: Wukong', year: 2024, genres: ['Action', 'RPG'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'red-dead-redemption-2', name: 'Red Dead Redemption 2', year: 2019, genres: ['Adventure'], demand: 'heavy', upscaling: 'DLSS/FSR', vramHeavy: true,
    overrides: { ultra: { note: 'Herbe et eau à Ultra très coûteuses ; volumétrie à Élevé suffit.' } } },
  { slug: 'elden-ring', name: 'Elden Ring', year: 2022, genres: ['RPG'], demand: 'moderate', rayTracing: true,
    overrides: { ultra: { note: 'FPS bloqué à 60 par le jeu.' } } },
  { slug: 'baldurs-gate-3', name: "Baldur's Gate 3", year: 2023, genres: ['RPG', 'Strategy'], demand: 'heavy', upscaling: 'DLSS/FSR' },
  { slug: 'the-witcher-3', name: 'The Witcher 3: Wild Hunt', year: 2015, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS/FSR', rayTracing: true },
  { slug: 'hogwarts-legacy', name: 'Hogwarts Legacy', year: 2023, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'starfield', name: 'Starfield', year: 2023, genres: ['RPG'], demand: 'extreme', upscaling: 'DLSS/FSR', vramHeavy: true },
  { slug: 'god-of-war', name: 'God of War', year: 2022, genres: ['Action'], demand: 'moderate', upscaling: 'DLSS/FSR' },
  { slug: 'forza-horizon-5', name: 'Forza Horizon 5', year: 2021, genres: ['Racing'], demand: 'moderate', upscaling: 'DLSS/FSR', rayTracing: true },
  { slug: 'call-of-duty-modern-warfare-iii', name: 'Call of Duty: Modern Warfare III', year: 2023, genres: ['Shooter'], demand: 'heavy', upscaling: 'DLSS/FSR', esport: true },
  { slug: 'counter-strike-2', name: 'Counter-Strike 2', year: 2023, genres: ['Shooter'], demand: 'light', esport: true },
  { slug: 'valorant', name: 'Valorant', year: 2020, genres: ['Shooter'], demand: 'light', esport: true },
  { slug: 'league-of-legends', name: 'League of Legends', year: 2009, genres: ['MOBA'], demand: 'light', esport: true },
  { slug: 'fortnite', name: 'Fortnite', year: 2017, genres: ['Shooter'], demand: 'moderate', upscaling: 'DLSS/TSR', rayTracing: true, esport: true,
    overrides: { ultra: { note: 'Nanite + Lumen : à réserver au jeu non compétitif.' } } },
  { slug: 'apex-legends', name: 'Apex Legends', year: 2019, genres: ['Shooter'], demand: 'moderate', esport: true },
  { slug: 'minecraft', name: 'Minecraft', year: 2011, genres: ['Simulator'], demand: 'light',
    overrides: { ultra: { view_distance: '24 chunks' }, high: { view_distance: '16 chunks' }, medium: { view_distance: '12 chunks' }, low: { view_distance: '8 chunks' } } },
  { slug: 'helldivers-2', name: 'Helldivers 2', year: 2024, genres: ['Shooter'], demand: 'heavy', upscaling: 'FSR' },
  { slug: 'microsoft-flight-simulator-2024', name: 'Microsoft Flight Simulator 2024', year: 2024, genres: ['Simulator'], demand: 'extreme', upscaling: 'DLSS/FSR', vramHeavy: true,
    overrides: { ultra: { note: 'Très dépendant du CPU ; activer Frame Generation si disponible.' } } },

  // V1.1 — jeux gourmands
  { slug: 'indiana-jones-great-circle', name: 'Indiana Jones et le Cercle Ancien', year: 2024, genres: ['Adventure', 'Action'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true,
    overrides: { ultra: { ray_tracing: 'Path tracing (RTX 4080+)', note: 'Ray tracing matériel obligatoire ; textures limitées par la VRAM.' } } },
  { slug: 'star-wars-outlaws', name: 'Star Wars Outlaws', year: 2024, genres: ['Adventure', 'Action'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'avatar-frontiers-of-pandora', name: 'Avatar: Frontiers of Pandora', year: 2023, genres: ['Adventure', 'Shooter'], demand: 'extreme', upscaling: 'DLSS/FSR', rayTracing: true, vramHeavy: true },
  { slug: 'dragons-dogma-2', name: "Dragon's Dogma 2", year: 2024, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS/FSR', rayTracing: true,
    overrides: { ultra: { note: 'Limité par le CPU dans les villes : la qualité graphique change peu les FPS.' } } },
  { slug: 'monster-hunter-wilds', name: 'Monster Hunter Wilds', year: 2025, genres: ['Action', 'RPG'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true,
    overrides: { ultra: { note: 'Frame Generation recommandée ; textures Haute résolution : 16 Go de VRAM.' } } },
  { slug: 'assassins-creed-shadows', name: "Assassin's Creed Shadows", year: 2025, genres: ['Adventure', 'Action'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'stalker-2', name: 'S.T.A.L.K.E.R. 2: Heart of Chornobyl', year: 2024, genres: ['Shooter', 'Adventure'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', vramHeavy: true,
    overrides: { ultra: { note: 'Très exigeant pour le CPU (Unreal Engine 5).' } } },
  { slug: 'silent-hill-2', name: 'Silent Hill 2', year: 2024, genres: ['Adventure'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'final-fantasy-xvi', name: 'Final Fantasy XVI', year: 2024, genres: ['RPG', 'Action'], demand: 'heavy', upscaling: 'DLSS/FSR', vramHeavy: true },
  { slug: 'final-fantasy-vii-rebirth', name: 'Final Fantasy VII Rebirth', year: 2025, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS', vramHeavy: true },
  { slug: 'kingdom-come-deliverance-ii', name: 'Kingdom Come: Deliverance II', year: 2025, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS' },
  { slug: 'doom-the-dark-ages', name: 'Doom: The Dark Ages', year: 2025, genres: ['Shooter'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', rayTracing: true,
    overrides: { low: { ray_tracing: 'Obligatoire (minimum)' }, medium: { ray_tracing: 'Obligatoire (minimum)' }, ultra: { ray_tracing: 'Path tracing (RTX 4080+)' } } },
  { slug: 'battlefield-6', name: 'Battlefield 6', year: 2025, genres: ['Shooter'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', esport: true },
  { slug: 'ghost-of-tsushima', name: 'Ghost of Tsushima', year: 2024, genres: ['Action', 'Adventure'], demand: 'moderate', upscaling: 'DLSS/FSR/XeSS' },
  { slug: 'horizon-forbidden-west', name: 'Horizon Forbidden West', year: 2024, genres: ['Action', 'RPG'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', vramHeavy: true },
  { slug: 'marvels-spider-man-2', name: "Marvel's Spider-Man 2", year: 2025, genres: ['Action', 'Adventure'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'the-last-of-us-part-i', name: 'The Last of Us Part I', year: 2023, genres: ['Action', 'Adventure'], demand: 'heavy', upscaling: 'DLSS/FSR', vramHeavy: true },
  { slug: 'dead-space', name: 'Dead Space', year: 2023, genres: ['Shooter', 'Adventure'], demand: 'heavy', upscaling: 'FSR', rayTracing: true },
  { slug: 'resident-evil-4', name: 'Resident Evil 4', year: 2023, genres: ['Shooter', 'Adventure'], demand: 'moderate', upscaling: 'FSR/DLSS', rayTracing: true, vramHeavy: true },
  { slug: 'a-plague-tale-requiem', name: 'A Plague Tale: Requiem', year: 2022, genres: ['Adventure'], demand: 'heavy', upscaling: 'DLSS/FSR', rayTracing: true },
  { slug: 'senuas-saga-hellblade-ii', name: "Hellblade II: Senua's Saga", year: 2024, genres: ['Adventure'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS',
    overrides: { ultra: { note: 'Lumen logiciel toujours actif (Unreal Engine 5).' } } },
  { slug: 'dying-light-2', name: 'Dying Light 2 Stay Human', year: 2022, genres: ['Action', 'RPG'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', rayTracing: true },
  { slug: 'metro-exodus-enhanced', name: 'Metro Exodus Enhanced Edition', year: 2021, genres: ['Shooter'], demand: 'heavy', upscaling: 'DLSS/FSR', rayTracing: true,
    overrides: { low: { ray_tracing: 'Obligatoire (illumination globale)' }, medium: { ray_tracing: 'Obligatoire (illumination globale)' } } },
  { slug: 'ratchet-and-clank-rift-apart', name: 'Ratchet & Clank: Rift Apart', year: 2023, genres: ['Action', 'Platform'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS', rayTracing: true, vramHeavy: true },
  { slug: 'clair-obscur-expedition-33', name: 'Clair Obscur: Expedition 33', year: 2025, genres: ['RPG'], demand: 'heavy', upscaling: 'DLSS/FSR/XeSS' },
  { slug: 'borderlands-4', name: 'Borderlands 4', year: 2025, genres: ['Shooter', 'RPG'], demand: 'extreme', upscaling: 'DLSS/FSR/XeSS', vramHeavy: true },
];

// Jeux absents de Steam (Alan Wake 2, Valorant, LoL, Fortnite, Minecraft) : pas d'appid, cover IGDB ou visuel généré.
const STEAM_APPIDS = {
  'cyberpunk-2077': 1091500,
  'black-myth-wukong': 2358720,
  'red-dead-redemption-2': 1174180,
  'elden-ring': 1245620,
  'baldurs-gate-3': 1086940,
  'the-witcher-3': 292030,
  'hogwarts-legacy': 990080,
  starfield: 1716740,
  'god-of-war': 1593500,
  'forza-horizon-5': 1551360,
  'call-of-duty-modern-warfare-iii': 2519060,
  'counter-strike-2': 730,
  'apex-legends': 1172470,
  'helldivers-2': 553850,
  'microsoft-flight-simulator-2024': 2537590,
  'indiana-jones-great-circle': 2677660,
  'star-wars-outlaws': 2842040,
  'avatar-frontiers-of-pandora': 2840770,
  'dragons-dogma-2': 2054970,
  'monster-hunter-wilds': 2246340,
  'assassins-creed-shadows': 3159330,
  'stalker-2': 1643320,
  'silent-hill-2': 2124490,
  'final-fantasy-xvi': 2515020,
  'final-fantasy-vii-rebirth': 2909400,
  'kingdom-come-deliverance-ii': 1771300,
  'doom-the-dark-ages': 3017860,
  'battlefield-6': 2807960,
  'ghost-of-tsushima': 2215430,
  'horizon-forbidden-west': 2420110,
  'marvels-spider-man-2': 2651280,
  'the-last-of-us-part-i': 1888930,
  'dead-space': 1693980,
  'resident-evil-4': 2050650,
  'a-plague-tale-requiem': 1182900,
  'senuas-saga-hellblade-ii': 2461850,
  'dying-light-2': 534380,
  'metro-exodus-enhanced': 412020,
  'ratchet-and-clank-rift-apart': 1895880,
  'clair-obscur-expedition-33': 1903340,
  'borderlands-4': 1285190,
};

const RT_REQUIRED = new Set(['indiana-jones-great-circle', 'doom-the-dark-ages', 'metro-exodus-enhanced']);
const CPU_HEAVY = new Set(['dragons-dogma-2', 'microsoft-flight-simulator-2024', 'stalker-2', 'monster-hunter-wilds', 'baldurs-gate-3']);

for (const g of GAMES) {
  g.steam = STEAM_APPIDS[g.slug] ?? null;
  g.rtRequired = RT_REQUIRED.has(g.slug);
  g.cpuHeavy = CPU_HEAVY.has(g.slug);
}

module.exports = { GAMES, DEMAND, TIERS, buildPresets };
